-- Phone-first authentication for residents and Security. Administrators keep
-- email/Google authentication but must verify a contact phone before creating
-- an organization.

create or replace function public.request_organization_membership(p_token_hash bytea)
returns table (request_id uuid, organization_id uuid, requested_role public.organization_role)
language plpgsql security definer set search_path = '' as $$
declare
  actor_user_id uuid := (select auth.uid());
  actor_user record;
  link record;
  created_id uuid;
begin
  if actor_user_id is null then raise exception 'authentication is required' using errcode = '42501'; end if;
  if p_token_hash is null or pg_catalog.octet_length(p_token_hash) <> 32 then
    raise exception 'join link is invalid or unavailable';
  end if;

  select * into link from private.organization_join_links
  where token_hash = p_token_hash and revoked_at is null and expires_at > clock_timestamp()
  for share;
  if not found then raise exception 'join link is invalid or unavailable'; end if;

  select email_confirmed_at, phone_confirmed_at, raw_user_meta_data into actor_user
  from auth.users where id = actor_user_id;
  if link.default_role = 'admin' and actor_user.email_confirmed_at is null then
    raise exception 'a verified email is required';
  end if;
  if link.default_role in ('host', 'security') and actor_user.phone_confirmed_at is null then
    raise exception 'a verified phone is required';
  end if;
  if link.default_role in ('host', 'security')
    and actor_user.raw_user_meta_data ->> 'account_type' is distinct from link.default_role::text then
    raise exception 'this account type does not match the organization invitation' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor_user_id::text, 0));
  if exists(select 1 from public.organization_memberships where user_id = actor_user_id) then
    raise exception 'membership request is not available';
  end if;
  if exists(select 1 from private.organization_membership_requests where user_id = actor_user_id and status = 'pending') then
    raise exception 'a membership request is already pending';
  end if;

  insert into private.organization_membership_requests(organization_id, join_link_id, user_id, requested_role)
  values(link.organization_id, link.id, actor_user_id, link.default_role)
  returning id into created_id;
  perform private.write_audit_event(link.organization_id, 'membership.requested',
    'organization_membership_requests', created_id, 'system', null,
    jsonb_build_object('requester_user_id', actor_user_id, 'requested_role', link.default_role,
      'authentication_method', case when link.default_role = 'admin' then 'email' else 'phone' end));
  return query select created_id, link.organization_id, link.default_role;
end;
$$;

create or replace function public.list_organization_join_access()
returns table (
  record_type text, record_id uuid, display_name text, email_verified boolean,
  role public.organization_role, status text, expires_at timestamptz, created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select organization_id from public.organization_memberships
    where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  )
  select 'link', link.id, null::text, false, link.default_role,
    case when link.revoked_at is not null then 'revoked'
      when link.expires_at <= statement_timestamp() then 'expired' else 'active' end,
    link.expires_at, link.created_at
  from private.organization_join_links link join actor using (organization_id)
  union all
  select 'request', request.id, coalesce(profile.full_name, 'Organization user'),
    case when request.requested_role = 'admin'
      then auth_user.email_confirmed_at is not null
      else auth_user.phone_confirmed_at is not null end,
    request.requested_role, request.status, null, request.created_at
  from private.organization_membership_requests request join actor using (organization_id)
  join auth.users auth_user on auth_user.id = request.user_id
  left join public.user_profiles profile on profile.user_id = request.user_id
  order by created_at desc limit 200;
$$;

create or replace function private.require_verified_admin_identity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by_user_id = (select auth.uid()) and not exists (
    select 1 from auth.users auth_user
    join public.user_profiles profile on profile.user_id = auth_user.id
    where auth_user.id = new.created_by_user_id
      and auth_user.email_confirmed_at is not null
      and auth_user.phone_confirmed_at is not null
      and profile.phone_verified_at is not null
      and profile.verified_phone_e164 = auth_user.phone
      and char_length(btrim(profile.full_name)) between 2 and 160
  ) then
    raise exception 'verified administrator name, email, and contact phone are required' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger organizations_require_verified_admin_identity
before insert on public.organizations
for each row execute function private.require_verified_admin_identity();

revoke all on function public.request_organization_membership(bytea) from public, anon, authenticated, service_role;
revoke all on function public.list_organization_join_access() from public, anon, authenticated, service_role;
revoke all on function private.require_verified_admin_identity() from public, anon, authenticated, service_role;
grant execute on function public.request_organization_membership(bytea) to authenticated;
grant execute on function public.list_organization_join_access() to authenticated;

comment on function public.request_organization_membership(bytea) is
  'Uses verified email for administrator invitations and verified phone for resident/Security invitations.';
