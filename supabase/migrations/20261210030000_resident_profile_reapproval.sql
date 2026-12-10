-- Sensitive primary-resident household changes pause access until Security
-- verifies the new location and an administrator restores the membership.

alter table public.organization_memberships
  add column profile_reapproval_required_at timestamptz;

alter table public.organization_memberships
  add constraint organization_memberships_profile_reapproval_host_only check (
    profile_reapproval_required_at is null or role = 'host'
  );

create index organization_memberships_profile_reapproval_idx
  on public.organization_memberships (organization_id, profile_reapproval_required_at)
  where profile_reapproval_required_at is not null;

create or replace function public.update_my_primary_resident_profile(
  p_full_name text,
  p_contact_email text,
  p_property_status text,
  p_area_zone text,
  p_house_number text,
  p_flat_unit text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_user_id uuid := auth.uid();
  actor_profile record;
  actor_membership record;
  protected_details_changed boolean;
begin
  if actor_user_id is null then
    raise exception 'authentication is required' using errcode = '42501';
  end if;

  select resident_status, property_status, area_zone, house_number, flat_unit
  into actor_profile
  from public.user_profiles
  where user_id = actor_user_id
  for update;
  if not found then raise exception 'resident profile is unavailable' using errcode = '42501'; end if;

  select id, organization_id, status, profile_reapproval_required_at
  into actor_membership
  from public.organization_memberships
  where user_id = actor_user_id and role = 'host'
  for update;

  if not found and not exists (
    select 1 from private.organization_membership_requests
    where user_id = actor_user_id and requested_role = 'host' and status = 'pending'
  ) then
    raise exception 'resident profile update is not permitted' using errcode = '42501';
  end if;

  p_full_name := nullif(pg_catalog.btrim(p_full_name), '');
  p_contact_email := nullif(pg_catalog.lower(pg_catalog.btrim(p_contact_email)), '');
  if p_full_name is null or pg_catalog.char_length(p_full_name) not between 2 and 160 then
    raise exception 'resident name is invalid';
  end if;
  if p_contact_email is not null and (
    pg_catalog.char_length(p_contact_email) > 320
    or p_contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ) then raise exception 'resident contact email is invalid'; end if;

  if actor_profile.resident_status = 'household_member' then
    update public.user_profiles
    set full_name = p_full_name, contact_email = p_contact_email
    where user_id = actor_user_id;
    return true;
  end if;
  if actor_profile.resident_status is distinct from 'primary' then
    raise exception 'primary resident profile is unavailable' using errcode = '42501';
  end if;

  p_property_status := nullif(pg_catalog.btrim(p_property_status), '');
  p_area_zone := nullif(pg_catalog.btrim(p_area_zone), '');
  p_house_number := nullif(pg_catalog.btrim(p_house_number), '');
  p_flat_unit := nullif(pg_catalog.btrim(p_flat_unit), '');
  if p_property_status is null or p_property_status not in ('landlord', 'tenant') then raise exception 'resident property status is invalid'; end if;
  if p_area_zone is null or pg_catalog.char_length(p_area_zone) not between 2 and 120 then raise exception 'resident area or zone is invalid'; end if;
  if p_house_number is null or pg_catalog.char_length(p_house_number) not between 1 and 80 then raise exception 'resident house number is invalid'; end if;
  if p_flat_unit is not null and pg_catalog.char_length(p_flat_unit) > 80 then raise exception 'resident flat or unit is invalid'; end if;

  protected_details_changed :=
    actor_profile.property_status is distinct from p_property_status
    or actor_profile.area_zone is distinct from p_area_zone
    or actor_profile.house_number is distinct from p_house_number
    or actor_profile.flat_unit is distinct from p_flat_unit;

  update public.user_profiles
  set full_name = p_full_name,
      contact_email = p_contact_email,
      address = pg_catalog.concat_ws(', ', p_house_number, p_flat_unit, p_area_zone),
      occupancy_type = p_property_status,
      property_status = p_property_status,
      area_zone = p_area_zone,
      house_number = p_house_number,
      flat_unit = p_flat_unit
  where user_id = actor_user_id;

  if protected_details_changed and actor_membership.id is not null
    and actor_membership.status = 'active' then
    update public.organization_memberships
    set status = 'suspended',
        location_verified_at = null,
        location_verified_by_membership_id = null,
        approved_at = null,
        approved_by_membership_id = null,
        profile_reapproval_required_at = clock_timestamp()
    where id = actor_membership.id;

    perform private.write_audit_event(
      actor_membership.organization_id, 'membership.resident_profile_reapproval_required',
      'organization_memberships', actor_membership.id, 'authenticated_user',
      actor_membership.id,
      pg_catalog.jsonb_build_object('household_details_changed', true)
    );
  end if;

  return true;
end;
$$;

create or replace function public.list_pending_host_location_verifications()
returns table (
  verification_target_id uuid, verification_target_type text, host_user_id uuid,
  full_name text, phone text, address text, occupancy_type text,
  profile_photo_path text, requested_at timestamptz, location_verified_at timestamptz,
  location_verified_by_name text
)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select organization_id from public.organization_memberships
    where user_id = (select auth.uid()) and role = 'security' and status = 'active'
  ), targets as (
    select request.id, 'request'::text as target_type, request.user_id,
      request.organization_id, request.created_at, request.location_verified_at,
      request.location_verified_by_membership_id
    from private.organization_membership_requests request join actor using (organization_id)
    where request.status = 'pending' and request.requested_role = 'host'
    union all
    select membership.id, 'membership'::text, membership.user_id,
      membership.organization_id, membership.created_at, membership.location_verified_at,
      membership.location_verified_by_membership_id
    from public.organization_memberships membership join actor using (organization_id)
    where membership.role = 'host' and membership.location_verified_at is null
      and (membership.status = 'active' or (
        membership.status = 'suspended' and membership.profile_reapproval_required_at is not null
      ))
  )
  select target.id, target.target_type, target.user_id, profile.full_name, profile.phone,
    profile.address, profile.occupancy_type, profile.profile_photo_path,
    target.created_at, target.location_verified_at, verifier_profile.full_name
  from targets target
  left join public.user_profiles profile on profile.user_id = target.user_id
  left join public.organization_memberships verifier
    on verifier.id = target.location_verified_by_membership_id
    and verifier.organization_id = target.organization_id
  left join public.user_profiles verifier_profile on verifier_profile.user_id = verifier.user_id
  order by target.created_at;
$$;

create or replace function public.verify_pending_host_location(
  p_target_id uuid, p_target_type text, p_address text, p_occupancy_type text
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record; target record;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'security' and status = 'active'
  for update;
  if not found then raise exception 'location verification is not permitted' using errcode = '42501'; end if;
  p_address := pg_catalog.btrim(p_address);
  p_occupancy_type := pg_catalog.lower(pg_catalog.btrim(p_occupancy_type));
  if p_address is null or pg_catalog.char_length(p_address) not between 5 and 300 then raise exception 'host address is invalid'; end if;
  if p_occupancy_type is null or p_occupancy_type not in ('landlord', 'tenant') then raise exception 'host occupancy type is invalid'; end if;
  if p_target_type not in ('request', 'membership') then raise exception 'host verification target is invalid'; end if;

  if p_target_type = 'request' then
    select id, user_id into target from private.organization_membership_requests
    where id = p_target_id and organization_id = actor.organization_id
      and requested_role = 'host' and status = 'pending' for update;
  else
    select id, user_id into target from public.organization_memberships
    where id = p_target_id and organization_id = actor.organization_id and role = 'host'
      and (status = 'active' or (status = 'suspended' and profile_reapproval_required_at is not null))
    for update;
  end if;
  if not found then raise exception 'host location request is not available'; end if;

  update public.user_profiles set address = p_address, occupancy_type = p_occupancy_type
  where user_id = target.user_id;
  if p_target_type = 'request' then
    update private.organization_membership_requests
    set location_verified_at = clock_timestamp(), location_verified_by_membership_id = actor.id
    where id = target.id;
  else
    update public.organization_memberships
    set location_verified_at = clock_timestamp(), location_verified_by_membership_id = actor.id
    where id = target.id;
  end if;
  perform private.write_audit_event(actor.organization_id,
    'membership.host_location_verified',
    case when p_target_type = 'request' then 'organization_membership_requests' else 'organization_memberships' end,
    target.id, 'authenticated_user', actor.id,
    pg_catalog.jsonb_build_object('occupancy_type', p_occupancy_type, 'target_type', p_target_type));
  return true;
end;
$$;

create or replace function public.manage_organization_membership(
  p_organization_id uuid, p_membership_id uuid,
  p_role public.organization_role, p_status public.membership_status
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record; target record;
begin
  select id, user_id into actor from public.organization_memberships
  where organization_id = p_organization_id and user_id = (select auth.uid())
    and role = 'admin' and status = 'active' for update;
  if not found then raise exception 'membership management is not permitted' using errcode = '42501'; end if;
  select * into target from public.organization_memberships
  where id = p_membership_id and organization_id = p_organization_id for update;
  if not found then raise exception 'membership is not available'; end if;
  if target.user_id = actor.user_id then raise exception 'administrators cannot change their own membership'; end if;
  if p_role is distinct from target.role then raise exception 'membership roles cannot be changed'; end if;
  if target.role = 'admin' and target.status = 'active' and p_status <> 'active'
    and not exists (select 1 from public.organization_memberships other
      where other.organization_id = p_organization_id and other.id <> target.id
        and other.role = 'admin' and other.status = 'active') then
    raise exception 'the organization must retain an active administrator';
  end if;
  if target.role = 'host' and p_status = 'active'
    and target.profile_reapproval_required_at is not null
    and (target.location_verified_at is null or target.location_verified_by_membership_id is null) then
    raise exception 'resident location must be verified before reapproval';
  end if;

  update public.organization_memberships
  set status = p_status,
      revoked_at = case when p_status = 'revoked' then coalesce(revoked_at, clock_timestamp()) else null end,
      approved_at = case when p_status = 'active' and profile_reapproval_required_at is not null then clock_timestamp() else approved_at end,
      approved_by_membership_id = case when p_status = 'active' and profile_reapproval_required_at is not null then actor.id else approved_by_membership_id end,
      profile_reapproval_required_at = case when p_status = 'active' then null else profile_reapproval_required_at end
  where id = target.id;

  perform private.write_audit_event(p_organization_id,
    case when target.profile_reapproval_required_at is not null and p_status = 'active'
      then 'membership.resident_profile_reapproved' else 'membership.status_updated' end,
    'organization_memberships', target.id, 'authenticated_user', actor.id,
    pg_catalog.jsonb_build_object('previous_status', target.status, 'new_status', p_status));
  return true;
end;
$$;

revoke all on function public.update_my_primary_resident_profile(text, text, text, text, text, text) from public, anon, service_role;
revoke all on function public.list_pending_host_location_verifications() from public, anon, service_role;
revoke all on function public.verify_pending_host_location(uuid, text, text, text) from public, anon, service_role;
revoke all on function public.manage_organization_membership(uuid, uuid, public.organization_role, public.membership_status) from public, anon, service_role;
grant execute on function public.update_my_primary_resident_profile(text, text, text, text, text, text) to authenticated;
grant execute on function public.list_pending_host_location_verifications() to authenticated;
grant execute on function public.verify_pending_host_location(uuid, text, text, text) to authenticated;
grant execute on function public.manage_organization_membership(uuid, uuid, public.organization_role, public.membership_status) to authenticated;

comment on column public.organization_memberships.profile_reapproval_required_at is
  'Set when an approved primary resident changes protected household details; cleared only after Security verification and administrator reapproval.';
