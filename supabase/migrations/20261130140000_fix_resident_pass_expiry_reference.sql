-- Qualify the credential expiry column so it cannot conflict with the
-- function's `expires_at` output column in PL/pgSQL.
create or replace function public.issue_resident_access_credential(
  p_token_hash bytea, p_code_hash bytea
)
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
  if p_token_hash is null or octet_length(p_token_hash) <> 32
    or p_code_hash is null or octet_length(p_code_hash) <> 32 then
    raise exception 'resident pass credential is invalid';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor.organization_id::text, 8142));
  if exists (
    select 1 from private.resident_access_credentials credential
    where credential.organization_id = actor.organization_id
      and credential.code_hash = p_code_hash
      and credential.expires_at > clock_timestamp()
      and credential.used_at is null and credential.revoked_at is null
  ) then
    raise exception 'resident pass code collision' using errcode = '23505';
  end if;

  update private.resident_access_credentials as existing
  set revoked_at = clock_timestamp()
  where existing.resident_membership_id = actor.id
    and existing.used_at is null
    and existing.revoked_at is null
    and existing.expires_at > clock_timestamp();

  expiry := clock_timestamp() + interval '5 minutes';
  insert into private.resident_access_credentials(
    organization_id, resident_membership_id, token_hash, code_hash, expires_at
  ) values (actor.organization_id, actor.id, p_token_hash, p_code_hash, expiry)
  returning id into created_id;
  return query select created_id, expiry;
end;
$$;

revoke all on function public.issue_resident_access_credential(bytea, bytea)
  from public, anon, authenticated, service_role;
grant execute on function public.issue_resident_access_credential(bytea, bytea)
  to authenticated;
