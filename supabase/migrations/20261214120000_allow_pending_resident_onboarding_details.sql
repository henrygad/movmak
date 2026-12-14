-- Allow a newly registered resident to complete residence onboarding before
-- Security verification and administrator approval create an active membership.

create or replace function public.update_my_residence_details(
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
  has_pending_resident_request boolean;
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
  if not found then
    raise exception 'resident profile is unavailable' using errcode = '42501';
  end if;

  select id, organization_id, status
  into actor_membership
  from public.organization_memberships
  where user_id = actor_user_id and role = 'host'
  for update;

  select exists (
    select 1
    from private.organization_membership_requests
    where user_id = actor_user_id
      and requested_role = 'host'
      and status = 'pending'
  ) into has_pending_resident_request;

  if actor_membership.id is null and not has_pending_resident_request then
    raise exception 'resident profile update is not permitted' using errcode = '42501';
  end if;
  if actor_profile.resident_status = 'household_member' then
    raise exception 'family members cannot change residence details' using errcode = '42501';
  end if;
  if actor_profile.resident_status is not null
    and actor_profile.resident_status <> 'primary' then
    raise exception 'primary resident profile is unavailable' using errcode = '42501';
  end if;

  p_property_status := nullif(pg_catalog.btrim(p_property_status), '');
  p_area_zone := nullif(pg_catalog.btrim(p_area_zone), '');
  p_house_number := nullif(pg_catalog.btrim(p_house_number), '');
  p_flat_unit := nullif(pg_catalog.btrim(p_flat_unit), '');

  if p_property_status is null or p_property_status not in ('landlord', 'tenant') then
    raise exception 'resident property status is invalid';
  end if;
  if p_area_zone is null or pg_catalog.char_length(p_area_zone) not between 2 and 120 then
    raise exception 'resident area or zone is invalid';
  end if;
  if p_house_number is null or pg_catalog.char_length(p_house_number) not between 1 and 80 then
    raise exception 'resident house number is invalid';
  end if;
  if p_flat_unit is not null and pg_catalog.char_length(p_flat_unit) > 80 then
    raise exception 'resident flat or unit is invalid';
  end if;

  protected_details_changed := actor_profile.property_status is distinct from p_property_status
    or actor_profile.area_zone is distinct from p_area_zone
    or actor_profile.house_number is distinct from p_house_number
    or actor_profile.flat_unit is distinct from p_flat_unit;

  update public.user_profiles
  set resident_status = coalesce(resident_status, 'primary'),
      address = pg_catalog.concat_ws(', ', p_house_number, p_flat_unit, p_area_zone),
      occupancy_type = p_property_status,
      property_status = p_property_status,
      area_zone = p_area_zone,
      house_number = p_house_number,
      flat_unit = p_flat_unit
  where user_id = actor_user_id;

  if protected_details_changed
    and actor_membership.id is not null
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
      actor_membership.organization_id,
      'membership.resident_profile_reapproval_required',
      'organization_memberships',
      actor_membership.id,
      'authenticated_user',
      actor_membership.id,
      pg_catalog.jsonb_build_object('residence_details_changed', true)
    );
  end if;

  return true;
end;
$$;

revoke all on function public.update_my_residence_details(text, text, text, text)
  from public, anon, service_role;
grant execute on function public.update_my_residence_details(text, text, text, text)
  to authenticated;

comment on function public.update_my_residence_details(text, text, text, text) is
  'Updates an authenticated primary resident residence profile, including initialization during a pending resident membership request; family members remain blocked.';
