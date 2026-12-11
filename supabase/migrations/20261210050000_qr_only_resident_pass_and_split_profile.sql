-- Resident gate passes use QR only. Personal details are saved separately
-- from residence details so ordinary contact updates never pause access.

alter table private.resident_access_credentials
  alter column code_hash drop not null;

create function public.issue_resident_access_credential(p_token_hash bytea)
returns table (credential_id uuid, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare actor record; created_id uuid; expiry timestamptz;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  join public.residential_household_members household_member
    on household_member.membership_id = membership.id
   and household_member.organization_id = membership.organization_id
   and household_member.status = 'active'
  join public.residential_households household
    on household.id = household_member.household_id
   and household.organization_id = membership.organization_id
   and household.status = 'active'
  where membership.user_id = (select auth.uid())
    and membership.role = 'host' and membership.status = 'active'
    and membership.location_verified_at is not null;
  if not found then raise exception 'resident pass is not available' using errcode = '42501'; end if;
  if p_token_hash is null or octet_length(p_token_hash) <> 32 then
    raise exception 'resident pass credential is invalid';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor.id::text, 8142));
  update private.resident_access_credentials existing
  set revoked_at = clock_timestamp()
  where existing.resident_membership_id = actor.id
    and existing.used_at is null and existing.revoked_at is null
    and existing.expires_at > clock_timestamp();

  expiry := clock_timestamp() + interval '5 minutes';
  insert into private.resident_access_credentials(
    organization_id, resident_membership_id, token_hash, code_hash, expires_at
  ) values (actor.organization_id, actor.id, p_token_hash, null, expiry)
  returning id into created_id;
  return query select created_id, expiry;
end;
$$;

create function public.check_my_resident_access_credential(p_token_hash bytea)
returns table (credential_id uuid, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select credential.id, credential.expires_at
  from private.resident_access_credentials credential
  join public.organization_memberships membership
    on membership.id = credential.resident_membership_id
   and membership.organization_id = credential.organization_id
  where membership.user_id = (select auth.uid())
    and membership.role = 'host' and membership.status = 'active'
    and credential.token_hash = p_token_hash
    and credential.expires_at > statement_timestamp()
    and credential.used_at is null and credential.revoked_at is null;
$$;

revoke all on function public.issue_resident_access_credential(bytea) from public, anon, service_role;
revoke all on function public.check_my_resident_access_credential(bytea) from public, anon, service_role;
grant execute on function public.issue_resident_access_credential(bytea) to authenticated;
grant execute on function public.check_my_resident_access_credential(bytea) to authenticated;

-- Transitional wrappers keep an older deployed web bundle able to issue and
-- validate its QR while ignoring the retired code hash argument.
create or replace function public.issue_resident_access_credential(p_token_hash bytea, p_code_hash bytea)
returns table (credential_id uuid, expires_at timestamptz)
language sql security definer set search_path = '' as $$
  select * from public.issue_resident_access_credential(p_token_hash);
$$;

create or replace function public.check_my_resident_access_credential(p_token_hash bytea, p_code_hash bytea)
returns table (credential_id uuid, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from public.check_my_resident_access_credential(p_token_hash);
$$;

revoke all on function public.issue_resident_access_credential(bytea, bytea) from public, anon, service_role;
revoke all on function public.check_my_resident_access_credential(bytea, bytea) from public, anon, service_role;
grant execute on function public.issue_resident_access_credential(bytea, bytea) to authenticated;
grant execute on function public.check_my_resident_access_credential(bytea, bytea) to authenticated;
revoke all on function public.preview_resident_access_by_code(bytea) from public, anon, authenticated, service_role;

create function public.update_my_member_personal_details(
  p_full_name text,
  p_contact_email text,
  p_profile_photo_path text default null
)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare actor_user_id uuid := auth.uid();
begin
  if actor_user_id is null then raise exception 'authentication is required' using errcode = '42501'; end if;
  if not exists (select 1 from public.user_profiles where user_id = actor_user_id) then
    raise exception 'profile is unavailable' using errcode = '42501';
  end if;
  p_full_name := nullif(pg_catalog.btrim(p_full_name), '');
  p_contact_email := nullif(pg_catalog.lower(pg_catalog.btrim(p_contact_email)), '');
  p_profile_photo_path := nullif(pg_catalog.btrim(p_profile_photo_path), '');
  if p_full_name is null or pg_catalog.char_length(p_full_name) not between 2 and 160 then raise exception 'member name is invalid'; end if;
  if p_contact_email is not null and (pg_catalog.char_length(p_contact_email) > 320 or p_contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then raise exception 'contact email is invalid'; end if;
  if p_profile_photo_path is not null and p_profile_photo_path <> (actor_user_id::text || '/profile') then raise exception 'profile photo path is invalid'; end if;

  update public.user_profiles
  set full_name = p_full_name,
      contact_email = p_contact_email,
      profile_photo_path = coalesce(p_profile_photo_path, profile_photo_path)
  where user_id = actor_user_id;
  return true;
end;
$$;

create function public.update_my_residence_details(
  p_property_status text,
  p_area_zone text,
  p_house_number text,
  p_flat_unit text default null
)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  actor_user_id uuid := auth.uid();
  actor_profile record;
  actor_membership record;
  protected_details_changed boolean;
begin
  if actor_user_id is null then raise exception 'authentication is required' using errcode = '42501'; end if;
  select resident_status, property_status, area_zone, house_number, flat_unit into actor_profile
  from public.user_profiles where user_id = actor_user_id for update;
  if not found then raise exception 'resident profile is unavailable' using errcode = '42501'; end if;
  if actor_profile.resident_status = 'household_member' then raise exception 'family members cannot change residence details' using errcode = '42501'; end if;
  if actor_profile.resident_status is distinct from 'primary' then raise exception 'primary resident profile is unavailable' using errcode = '42501'; end if;

  select id, organization_id, status into actor_membership
  from public.organization_memberships where user_id = actor_user_id and role = 'host' for update;
  if not found and not exists (select 1 from private.organization_membership_requests where user_id = actor_user_id and requested_role = 'host' and status = 'pending') then
    raise exception 'resident profile update is not permitted' using errcode = '42501';
  end if;

  p_property_status := nullif(pg_catalog.btrim(p_property_status), '');
  p_area_zone := nullif(pg_catalog.btrim(p_area_zone), '');
  p_house_number := nullif(pg_catalog.btrim(p_house_number), '');
  p_flat_unit := nullif(pg_catalog.btrim(p_flat_unit), '');
  if p_property_status not in ('landlord', 'tenant') then raise exception 'resident property status is invalid'; end if;
  if p_area_zone is null or pg_catalog.char_length(p_area_zone) not between 2 and 120 then raise exception 'resident area or zone is invalid'; end if;
  if p_house_number is null or pg_catalog.char_length(p_house_number) not between 1 and 80 then raise exception 'resident house number is invalid'; end if;
  if p_flat_unit is not null and pg_catalog.char_length(p_flat_unit) > 80 then raise exception 'resident flat or unit is invalid'; end if;

  protected_details_changed := actor_profile.property_status is distinct from p_property_status
    or actor_profile.area_zone is distinct from p_area_zone
    or actor_profile.house_number is distinct from p_house_number
    or actor_profile.flat_unit is distinct from p_flat_unit;

  update public.user_profiles set
    address = pg_catalog.concat_ws(', ', p_house_number, p_flat_unit, p_area_zone),
    occupancy_type = p_property_status, property_status = p_property_status,
    area_zone = p_area_zone, house_number = p_house_number, flat_unit = p_flat_unit
  where user_id = actor_user_id;

  if protected_details_changed and actor_membership.id is not null and actor_membership.status = 'active' then
    update public.organization_memberships set status = 'suspended', location_verified_at = null,
      location_verified_by_membership_id = null, approved_at = null,
      approved_by_membership_id = null, profile_reapproval_required_at = clock_timestamp()
    where id = actor_membership.id;
    perform private.write_audit_event(actor_membership.organization_id,
      'membership.resident_profile_reapproval_required', 'organization_memberships', actor_membership.id,
      'authenticated_user', actor_membership.id, pg_catalog.jsonb_build_object('residence_details_changed', true));
  end if;
  return true;
end;
$$;

revoke all on function public.update_my_member_personal_details(text, text, text) from public, anon, service_role;
revoke all on function public.update_my_residence_details(text, text, text, text) from public, anon, service_role;
grant execute on function public.update_my_member_personal_details(text, text, text) to authenticated;
grant execute on function public.update_my_residence_details(text, text, text, text) to authenticated;

revoke execute on function public.update_my_primary_resident_profile(text, text, text, text, text, text) from authenticated;

create function private.sync_primary_household_after_residence_reapproval()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.profile_reapproval_required_at is not null
    and new.profile_reapproval_required_at is null
    and new.status = 'active'
    and new.role = 'host' then
    update public.residential_households household
    set area_zone = profile.area_zone,
        house_number = profile.house_number,
        flat_unit = profile.flat_unit,
        property_status = profile.property_status,
        updated_at = clock_timestamp()
    from public.user_profiles profile
    where household.primary_membership_id = new.id
      and household.organization_id = new.organization_id
      and profile.user_id = new.user_id;
  end if;
  return new;
end;
$$;

revoke all on function private.sync_primary_household_after_residence_reapproval()
from public, anon, authenticated, service_role;

create trigger organization_memberships_sync_reapproved_residence
after update of status, profile_reapproval_required_at on public.organization_memberships
for each row execute function private.sync_primary_household_after_residence_reapproval();

comment on function public.update_my_member_personal_details(text, text, text) is
  'Updates name, contact email, and an optional private profile photo without changing membership approval.';
comment on function public.update_my_residence_details(text, text, text, text) is
  'Updates primary-resident address and occupancy, requiring reapproval when approved values change.';
