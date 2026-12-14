-- Keep Security's resident-location confirmation aligned with the structured
-- residence form completed by primary residents.

drop function public.list_pending_host_location_verifications();

create function public.list_pending_host_location_verifications()
returns table (
  verification_target_id uuid,
  verification_target_type text,
  host_user_id uuid,
  full_name text,
  phone text,
  address text,
  occupancy_type text,
  property_status text,
  area_zone text,
  house_number text,
  flat_unit text,
  profile_photo_path text,
  requested_at timestamptz,
  location_verified_at timestamptz,
  location_verified_by_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  with actor as (
    select organization_id
    from public.organization_memberships
    where user_id = (select auth.uid())
      and role = 'security'
      and status = 'active'
  ), targets as (
    select request.id, 'request'::text as target_type, request.user_id,
      request.organization_id, request.created_at, request.location_verified_at,
      request.location_verified_by_membership_id
    from private.organization_membership_requests request
    join actor using (organization_id)
    where request.status = 'pending' and request.requested_role = 'host'
    union all
    select membership.id, 'membership'::text, membership.user_id,
      membership.organization_id, membership.created_at, membership.location_verified_at,
      membership.location_verified_by_membership_id
    from public.organization_memberships membership
    join actor using (organization_id)
    where membership.role = 'host'
      and membership.location_verified_at is null
      and (membership.status = 'active' or (
        membership.status = 'suspended'
        and membership.profile_reapproval_required_at is not null
      ))
  )
  select target.id, target.target_type, target.user_id, profile.full_name, profile.phone,
    profile.address, profile.occupancy_type, profile.property_status, profile.area_zone,
    profile.house_number, profile.flat_unit, profile.profile_photo_path,
    target.created_at, target.location_verified_at, verifier_profile.full_name
  from targets target
  left join public.user_profiles profile on profile.user_id = target.user_id
  left join public.organization_memberships verifier
    on verifier.id = target.location_verified_by_membership_id
    and verifier.organization_id = target.organization_id
  left join public.user_profiles verifier_profile on verifier_profile.user_id = verifier.user_id
  order by target.created_at;
$$;

drop function public.verify_pending_host_location(uuid, text, text, text);

create function public.verify_pending_host_location(
  p_target_id uuid,
  p_target_type text,
  p_occupancy_type text,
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
  actor record;
  target record;
begin
  select id, organization_id into actor
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'security' and status = 'active'
  for update;
  if not found then
    raise exception 'location verification is not permitted' using errcode = '42501';
  end if;

  p_occupancy_type := nullif(pg_catalog.lower(pg_catalog.btrim(p_occupancy_type)), '');
  p_area_zone := nullif(pg_catalog.btrim(p_area_zone), '');
  p_house_number := nullif(pg_catalog.btrim(p_house_number), '');
  p_flat_unit := nullif(pg_catalog.btrim(p_flat_unit), '');

  if p_occupancy_type is null or p_occupancy_type not in ('landlord', 'tenant') then
    raise exception 'resident occupancy status is invalid';
  end if;
  if p_area_zone is null or pg_catalog.char_length(p_area_zone) not between 2 and 120 then
    raise exception 'resident area or zone is invalid';
  end if;
  if p_house_number is null or pg_catalog.char_length(p_house_number) not between 1 and 80 then
    raise exception 'resident house number or name is invalid';
  end if;
  if p_flat_unit is not null and pg_catalog.char_length(p_flat_unit) > 80 then
    raise exception 'resident flat or unit is invalid';
  end if;
  if p_target_type not in ('request', 'membership') then
    raise exception 'resident verification target is invalid';
  end if;

  if p_target_type = 'request' then
    select id, user_id into target
    from private.organization_membership_requests
    where id = p_target_id and organization_id = actor.organization_id
      and requested_role = 'host' and status = 'pending'
    for update;
  else
    select id, user_id into target
    from public.organization_memberships
    where id = p_target_id and organization_id = actor.organization_id and role = 'host'
      and (status = 'active' or (status = 'suspended' and profile_reapproval_required_at is not null))
    for update;
  end if;
  if not found then
    raise exception 'resident location request is not available';
  end if;

  update public.user_profiles
  set resident_status = coalesce(resident_status, 'primary'),
      address = pg_catalog.concat_ws(', ', p_house_number, p_flat_unit, p_area_zone),
      occupancy_type = p_occupancy_type,
      property_status = p_occupancy_type,
      area_zone = p_area_zone,
      house_number = p_house_number,
      flat_unit = p_flat_unit
  where user_id = target.user_id;

  if p_target_type = 'request' then
    update private.organization_membership_requests
    set location_verified_at = clock_timestamp(),
        location_verified_by_membership_id = actor.id
    where id = target.id;
  else
    update public.organization_memberships
    set location_verified_at = clock_timestamp(),
        location_verified_by_membership_id = actor.id
    where id = target.id;
  end if;

  perform private.write_audit_event(
    actor.organization_id,
    'membership.host_location_verified',
    case when p_target_type = 'request'
      then 'organization_membership_requests'
      else 'organization_memberships'
    end,
    target.id,
    'authenticated_user',
    actor.id,
    pg_catalog.jsonb_build_object(
      'occupancy_type', p_occupancy_type,
      'target_type', p_target_type,
      'structured_address_verified', true
    )
  );
  return true;
end;
$$;

revoke all on function public.list_pending_host_location_verifications()
  from public, anon, service_role;
grant execute on function public.list_pending_host_location_verifications()
  to authenticated;

revoke all on function public.verify_pending_host_location(uuid, text, text, text, text, text)
  from public, anon, service_role;
grant execute on function public.verify_pending_host_location(uuid, text, text, text, text, text)
  to authenticated;

comment on function public.verify_pending_host_location(uuid, text, text, text, text, text) is
  'Allows active Security members to confirm a primary resident structured residence details in person before administrator approval.';
