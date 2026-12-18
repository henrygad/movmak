-- V1 allows confirmed Google or phone identities for operational members.
-- The existing invitation, approval, and resident location requirements still apply.
create function private.operational_identity_method(p_user_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when account.email_confirmed_at is not null and exists (
      select 1 from auth.identities identity
      where identity.user_id = account.id and identity.provider = 'google'
        and identity.identity_data ->> 'email_verified' = 'true'
        and lower(identity.identity_data ->> 'email') = lower(account.email)
    ) then 'google'
    when account.phone_confirmed_at is not null
      and account.phone ~ '^[+]?[1-9][0-9]{7,14}$' then 'phone'
    else null end
  from auth.users account where account.id = p_user_id;
$$;
revoke all on function private.operational_identity_method(uuid)
  from public, anon, authenticated, service_role;

create or replace function private.require_verified_phone_for_new_operational_member()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role in ('host', 'security') and new.status = 'active'
    and private.operational_identity_method(new.user_id) is null then
    raise exception 'a verified Google account or phone is required before approval' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function private.require_verified_admin_identity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by_user_id = (select auth.uid()) and not exists (
    select 1 from auth.users account
    join public.user_profiles profile on profile.user_id = account.id
    where account.id = new.created_by_user_id
      and account.email_confirmed_at is not null
      and char_length(btrim(profile.full_name)) between 2 and 160
  ) then
    raise exception 'verified administrator name and email are required' using errcode = '42501';
  end if;
  return new;
end;
$$;
comment on function private.require_verified_admin_identity() is
  'Requires a verified administrator email and profile name. Contact phone is optional.';

create or replace function public.request_organization_membership(p_token_hash bytea)
returns table (request_id uuid, organization_id uuid, requested_role public.organization_role)
language plpgsql security definer set search_path = '' as $$
declare
  actor_user_id uuid := (select auth.uid());
  actor_user record;
  identity_method text;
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

  select email_confirmed_at, raw_user_meta_data into actor_user
  from auth.users where id = actor_user_id;
  if link.default_role = 'admin' and actor_user.email_confirmed_at is null then
    raise exception 'a verified email is required';
  end if;
  identity_method := private.operational_identity_method(actor_user_id);
  if link.default_role in ('host', 'security') and identity_method is null then
    raise exception 'a verified Google account or phone is required' using errcode = '42501';
  end if;
  if link.default_role in ('host', 'security')
    and (identity_method = 'phone' or actor_user.raw_user_meta_data ->> 'account_type' is not null)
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
      'authentication_method', case when link.default_role = 'admin' then 'email' else identity_method end));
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
      else private.operational_identity_method(request.user_id) is not null end,
    request.requested_role, request.status, null, request.created_at
  from private.organization_membership_requests request join actor using (organization_id)
  join auth.users auth_user on auth_user.id = request.user_id
  left join public.user_profiles profile on profile.user_id = request.user_id
  order by created_at desc limit 200;
$$;

create or replace function public.review_organization_membership_request(
  p_request_id uuid,
  p_decision text,
  p_assigned_role public.organization_role
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
  target record;
  target_profile record;
begin
  select id, organization_id, user_id into actor
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  for update;
  if not found then raise exception 'membership approval is not permitted' using errcode = '42501'; end if;
  if p_decision not in ('approve', 'reject') then raise exception 'membership decision is invalid'; end if;

  select * into target
  from private.organization_membership_requests
  where id = p_request_id and organization_id = actor.organization_id and status = 'pending'
  for update;
  if not found then raise exception 'membership request is not available'; end if;
  if target.user_id = actor.user_id then raise exception 'self approval is not permitted'; end if;
  if exists(select 1 from public.organization_memberships where user_id = target.user_id) then
    raise exception 'user already has an organization membership';
  end if;
  if p_assigned_role is distinct from target.requested_role then
    raise exception 'assigned role must match the invitation role';
  end if;

  if p_decision = 'approve' then
    if target.requested_role = 'admin' and not exists (
      select 1 from auth.users where id = target.user_id and email_confirmed_at is not null
    ) then raise exception 'a verified email is required' using errcode = '42501'; end if;
    select full_name, address, occupancy_type into target_profile
    from public.user_profiles where user_id = target.user_id;
    if not found or nullif(btrim(target_profile.full_name), '') is null then
      raise exception 'member profile requires a full name';
    end if;
    if target.requested_role = 'host' and (
      target_profile.address is null
      or target_profile.occupancy_type is null
      or target.location_verified_at is null
      or target.location_verified_by_membership_id is null
    ) then
      raise exception 'host location must be verified before approval';
    end if;

    insert into public.organization_memberships(
      organization_id, user_id, role, status, created_by_user_id,
      location_verified_at, location_verified_by_membership_id,
      approved_at, approved_by_membership_id
    ) values(
      actor.organization_id, target.user_id, target.requested_role, 'active', actor.user_id,
      case when target.requested_role = 'host' then target.location_verified_at else null end,
      case when target.requested_role = 'host' then target.location_verified_by_membership_id else null end,
      clock_timestamp(), actor.id
    );
  end if;

  update private.organization_membership_requests
  set status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
      reviewed_by_membership_id = actor.id,
      reviewed_at = clock_timestamp()
  where id = target.id;

  perform private.write_audit_event(
    actor.organization_id,
    case when p_decision = 'approve' then 'membership.request_approved' else 'membership.request_rejected' end,
    'organization_membership_requests', target.id, 'authenticated_user', actor.id,
    pg_catalog.jsonb_build_object(
      'assigned_role', case when p_decision = 'approve' then target.requested_role else null end,
      'location_verified_by_membership_id', case when target.requested_role = 'host' then target.location_verified_by_membership_id else null end
    )
  );
  return true;
end;
$$;

create or replace function public.register_resident_expected_visit(
  p_full_name text,
  p_phone text,
  p_purpose text,
  p_qr_token_hash bytea,
  p_idempotency_key_hash bytea,
  p_input_fingerprint bytea,
  p_group_size smallint default 1
)
returns table (registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare actor record; submission record; new_visitor_id uuid; new_visit_id uuid; new_visit_reference text; credential_id uuid; synthetic_token_hash bytea;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid()) and membership.role = 'host'
    and membership.status = 'active';
  if not found then raise exception 'resident visit registration is not permitted' using errcode = '42501'; end if;
  if p_qr_token_hash is null or p_idempotency_key_hash is null or p_input_fingerprint is null
    or octet_length(p_qr_token_hash) <> 32 or octet_length(p_idempotency_key_hash) <> 32 or octet_length(p_input_fingerprint) <> 32 then raise exception 'visit credentials are invalid'; end if;
  if char_length(btrim(p_full_name)) not between 2 and 160 or btrim(p_phone) !~ '^[+][1-9][0-9]{7,14}$'
    or char_length(btrim(p_purpose)) not between 2 and 500 or p_group_size not between 1 and 100 then raise exception 'visit details are invalid'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor.id::text || pg_catalog.encode(p_idempotency_key_hash, 'hex'), 4));
  select i.*, v.visit_reference into submission from public.visit_submission_idempotency i
  left join public.visits v on v.id = i.visit_id and v.organization_id = i.organization_id
  where i.channel = 'resident_direct' and i.scope_id = actor.id and i.key_hash = p_idempotency_key_hash for update of i;
  if found then
    if submission.input_fingerprint <> p_input_fingerprint then raise exception 'idempotency key was already used with different details'; end if;
    return query select submission.visit_id, submission.visit_reference, true; return;
  end if;
  insert into public.visit_submission_idempotency(organization_id, channel, scope_id, key_hash, input_fingerprint)
  values(actor.organization_id, 'resident_direct', actor.id, p_idempotency_key_hash, p_input_fingerprint) returning * into submission;
  synthetic_token_hash := extensions.digest(actor.id::text || pg_catalog.encode(p_idempotency_key_hash, 'hex'), 'sha256');
  insert into public.invitation_credentials(organization_id, host_membership_id, token_hash, expires_at, created_by_membership_id)
  values(actor.organization_id, actor.id, synthetic_token_hash, clock_timestamp() + interval '5 minutes', actor.id) returning id into credential_id;
  insert into public.visitors(organization_id, full_name, phone, phone_not_provided, created_by_membership_id)
  values(actor.organization_id, btrim(p_full_name), btrim(p_phone), false, actor.id) returning id into new_visitor_id;
  insert into public.visits(organization_id, visitor_id, host_membership_id, entry_method, purpose, group_size, status, invitation_credential_id, created_by_membership_id)
  values(actor.organization_id, new_visitor_id, actor.id, 'invitation', btrim(p_purpose), p_group_size, 'expected', credential_id, null)
  returning id, visits.visit_reference into new_visit_id, new_visit_reference;
  insert into public.visit_qr_credentials(organization_id, visit_id, token_hash) values(actor.organization_id, new_visit_id, p_qr_token_hash);
  update public.visit_submission_idempotency set visit_id = new_visit_id, completed_at = clock_timestamp() where id = submission.id;
  perform private.write_audit_event(actor.organization_id, 'visit.resident_registered', 'visits', new_visit_id, 'authenticated_user', actor.id, jsonb_build_object('visit_reference', new_visit_reference));
  return query select new_visit_id, new_visit_reference, false;
end;
$$;

create or replace function public.create_family_invitation(
  p_full_name text,
  p_email text,
  p_token_hash bytea,
  p_expires_at timestamptz
)
returns table (invitation_id uuid, household_id uuid)
language plpgsql security definer set search_path = '' as $$
declare actor record; household record; created_id uuid;
begin
  select membership.id, membership.organization_id, membership.user_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid()) and membership.role = 'host'
    and membership.status = 'active';
  if not found then raise exception 'family invitation is not permitted' using errcode = '42501'; end if;
  select h.* into household from public.residential_households h
  where h.primary_membership_id = actor.id and h.organization_id = actor.organization_id and h.status = 'active';
  if not found then raise exception 'an active primary household is required'; end if;
  p_full_name := btrim(p_full_name); p_email := lower(btrim(p_email));
  if char_length(p_full_name) not between 2 and 160 or p_email is null or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'family invitation details are invalid'; end if;
  if p_token_hash is null or octet_length(p_token_hash) <> 32 then raise exception 'family invitation credential is invalid'; end if;
  if p_expires_at <= clock_timestamp() or p_expires_at > clock_timestamp() + interval '14 days' then raise exception 'family invitation expiry is invalid'; end if;
  if exists (
    select 1 from public.organization_memberships m join auth.users u on u.id = m.user_id
    where m.organization_id = actor.organization_id and lower(u.email) = p_email and m.status <> 'revoked'
  ) then raise exception 'this person already belongs to the organization'; end if;
  insert into private.family_invitations(organization_id, household_id, invited_by_membership_id, full_name, email, token_hash, expires_at, delivery_status)
  values(actor.organization_id, household.id, actor.id, p_full_name, p_email, p_token_hash, p_expires_at, 'created')
  returning id into created_id;
  perform private.write_audit_event(actor.organization_id, 'family.invitation_created', 'family_invitations', created_id, 'authenticated_user', actor.id, jsonb_build_object('household_id', household.id));
  return query select created_id, household.id;
end;
$$;

create or replace function public.create_family_phone_invitation(
  p_full_name text,
  p_phone_e164 text,
  p_token_hash bytea,
  p_expires_at timestamptz
)
returns table (invitation_id uuid, household_id uuid)
language plpgsql security definer set search_path = '' as $$
declare actor record; household record; created_id uuid;
begin
  select membership.id, membership.organization_id, membership.user_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid()) and membership.role = 'host'
    and membership.status = 'active';
  if not found then raise exception 'family invitation is not permitted' using errcode = '42501'; end if;

  select h.* into household from public.residential_households h
  where h.primary_membership_id = actor.id and h.organization_id = actor.organization_id and h.status = 'active';
  if not found then raise exception 'an active primary household is required'; end if;

  p_full_name := btrim(p_full_name);
  p_phone_e164 := btrim(p_phone_e164);
  if char_length(p_full_name) not between 2 and 160 or p_phone_e164 !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'family invitation details are invalid';
  end if;
  if p_token_hash is null or octet_length(p_token_hash) <> 32 then raise exception 'family invitation credential is invalid'; end if;
  if p_expires_at <= clock_timestamp() or p_expires_at > clock_timestamp() + interval '14 days' then raise exception 'family invitation expiry is invalid'; end if;

  if exists (
    select 1 from public.organization_memberships membership
    join auth.users account on account.id = membership.user_id
    where membership.organization_id = actor.organization_id
      and ltrim(account.phone, '+') = ltrim(p_phone_e164, '+')
      and membership.status <> 'revoked'
  ) then raise exception 'this person already belongs to the organization'; end if;

  insert into private.family_invitations(
    organization_id, household_id, invited_by_membership_id, full_name,
    email, phone_e164, token_hash, expires_at, delivery_status
  ) values (
    actor.organization_id, household.id, actor.id, p_full_name,
    null, p_phone_e164, p_token_hash, p_expires_at, 'created'
  ) returning id into created_id;

  perform private.write_audit_event(
    actor.organization_id, 'family.invitation_created', 'family_invitations',
    created_id, 'authenticated_user', actor.id,
    jsonb_build_object('household_id', household.id, 'delivery', 'resident_shared_link')
  );
  return query select created_id, household.id;
end;
$$;

create or replace function public.accept_family_invitation(p_token_hash bytea)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor_user record; invitation record; household record; membership_id uuid; canonical_phone text;
begin
  select id, lower(email) as email, email_confirmed_at, phone, phone_confirmed_at
  into actor_user from auth.users where id = (select auth.uid());
  if not found then raise exception 'authentication is required' using errcode = '42501'; end if;
  if actor_user.phone_confirmed_at is not null and actor_user.phone ~ '^[+]?[1-9][0-9]{7,14}$' then
    canonical_phone := '+' || ltrim(actor_user.phone, '+');
  end if;

  select * into invitation from private.family_invitations where token_hash = p_token_hash for update;
  if not found or invitation.revoked_at is not null or invitation.accepted_at is not null or invitation.expires_at <= clock_timestamp() then
    raise exception 'family invitation is invalid or unavailable';
  end if;

  if invitation.phone_e164 is not null then
    if actor_user.phone <> invitation.phone_e164 then
      raise exception 'sign in with the invited phone number' using errcode = '42501';
    end if;
  elsif actor_user.email is null or actor_user.email_confirmed_at is null or actor_user.email <> invitation.email then
    raise exception 'sign in with the invited email address' using errcode = '42501';
  end if;

  if exists(select 1 from public.organization_memberships where user_id = actor_user.id) then
    raise exception 'this account already has an organization membership';
  end if;

  select * into household from public.residential_households
  where id = invitation.household_id and organization_id = invitation.organization_id and status = 'active' for update;
  if not found or not exists(select 1 from public.organization_memberships where id = household.primary_membership_id and status = 'active') then
    raise exception 'the primary household is not eligible';
  end if;

  update public.user_profiles set
    full_name = invitation.full_name, phone = actor_user.phone,
    verified_phone_e164 = actor_user.phone, phone_verified_at = actor_user.phone_confirmed_at,
    resident_status = 'household_member', property_status = household.property_status,
    area_zone = household.area_zone, house_number = household.house_number,
    flat_unit = household.flat_unit,
    address = concat_ws(', ', household.house_number, household.flat_unit, household.area_zone),
    occupancy_type = household.property_status
  where user_id = actor_user.id;

  insert into public.organization_memberships(
    organization_id, user_id, role, status, created_by_user_id,
    approved_at, approved_by_membership_id
  ) values (
    invitation.organization_id, actor_user.id, 'host', 'active',
    (select user_id from public.organization_memberships where id = household.primary_membership_id),
    clock_timestamp(), household.primary_membership_id
  ) returning id into membership_id;

  insert into public.residential_household_members(organization_id, household_id, membership_id, member_kind)
  values(invitation.organization_id, household.id, membership_id, 'member');

  update private.family_invitations set
    accepted_at = clock_timestamp(), accepted_by_membership_id = membership_id,
    delivery_status = 'accepted'
  where id = invitation.id;

  perform private.write_audit_event(
    invitation.organization_id, 'family.invitation_accepted', 'family_invitations',
    invitation.id, 'authenticated_user', membership_id,
    jsonb_build_object('household_id', household.id)
  );
  return membership_id;
end;
$$;

comment on function public.request_organization_membership(bytea) is
  'Validates invitation roles and permits verified Google or phone identities for operational members.';

create or replace function public.update_my_admin_contact_details(
  p_contact_email text,
  p_contact_phone text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
begin
  select id, organization_id, user_id into actor
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'administrator contact update is not permitted' using errcode = '42501'; end if;

  p_contact_email := nullif(pg_catalog.lower(pg_catalog.btrim(p_contact_email)), '');
  p_contact_phone := nullif(pg_catalog.btrim(p_contact_phone), '');
  if p_contact_email is not null and (
    pg_catalog.char_length(p_contact_email) > 320
    or p_contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ) then raise exception 'contact email is invalid'; end if;
  if p_contact_phone is not null and p_contact_phone !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'contact phone is invalid';
  end if;

  update public.user_profiles
  set contact_email = p_contact_email, phone = p_contact_phone
  where user_id = actor.user_id;
  if not found then raise exception 'administrator profile is unavailable'; end if;

  perform private.write_audit_event(
    actor.organization_id, 'administrator.contact_updated', 'user_profiles',
    actor.user_id, 'authenticated_user', actor.id,
    jsonb_build_object('contact_email_present', p_contact_email is not null, 'contact_phone_present', p_contact_phone is not null)
  );
  return true;
end;
$$;
