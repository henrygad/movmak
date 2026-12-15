begin;

alter table public.host_verification_codes
  add column purpose text;

alter table public.host_verification_codes
  add constraint host_verification_codes_purpose_check
  check (purpose is null or purpose in (
    'Social visit', 'Business meeting', 'Delivery', 'Maintenance or repairs',
    'Domestic work', 'Event', 'Overnight stay', 'Other'
  ));

create index host_verification_codes_host_created_idx
  on public.host_verification_codes(host_membership_id, created_at desc);

create function public.issue_resident_host_code(p_code_hash bytea, p_purpose text)
returns table(host_code_expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare actor record; issued_at timestamptz := clock_timestamp();
begin
  if p_code_hash is null or pg_catalog.octet_length(p_code_hash) <> 32 then raise exception 'credential input is invalid'; end if;
  select membership.id, membership.organization_id, membership.location_verified_at,
    membership.location_verified_by_membership_id, policy.allowed_visitor_purposes
  into actor
  from public.organization_memberships membership
  join public.organization_policies policy on policy.organization_id = membership.organization_id
  where membership.user_id = (select auth.uid()) and membership.status = 'active' and membership.role = 'host'
  for update of membership;
  if not found then raise exception 'host operation is not permitted'; end if;
  if actor.location_verified_at is null or actor.location_verified_by_membership_id is null then raise exception 'verified host profile is required before issuing credentials'; end if;
  if p_purpose is null or not (btrim(p_purpose) = any(actor.allowed_visitor_purposes)) then raise exception 'visit purpose is not allowed'; end if;
  if (select pg_catalog.count(*) from public.host_verification_codes where host_membership_id = actor.id and created_at > issued_at - interval '1 minute') >= 5
    or (select pg_catalog.count(*) from public.host_verification_codes where host_membership_id = actor.id and created_at > issued_at - interval '1 hour') >= 60
  then raise exception 'host credential issuance is rate limited'; end if;
  update public.host_verification_codes set revoked_at = issued_at
  where organization_id = actor.organization_id and host_membership_id = actor.id
    and revoked_at is null and expires_at > issued_at;
  insert into public.host_verification_codes(
    organization_id, host_membership_id, code_hash, valid_from, expires_at,
    created_by_membership_id, created_at, purpose
  ) values (
    actor.organization_id, actor.id, p_code_hash, issued_at, issued_at + interval '5 minutes',
    actor.id, issued_at, btrim(p_purpose)
  );
  return query select issued_at + interval '5 minutes';
end;
$$;

create function public.issue_resident_invitation_link(p_invitation_token_hash bytea, p_purpose text)
returns table(invitation_expires_at timestamptz, max_companion_count smallint)
language plpgsql security definer set search_path = '' as $$
declare actor record; issued_at timestamptz := clock_timestamp();
begin
  if p_invitation_token_hash is null or pg_catalog.octet_length(p_invitation_token_hash) <> 32 then raise exception 'credential input is invalid'; end if;
  select membership.id, membership.organization_id, membership.location_verified_at,
    membership.location_verified_by_membership_id, policy.allowed_visitor_purposes, policy.max_visitor_companions
  into actor
  from public.organization_memberships membership
  join public.organization_policies policy on policy.organization_id = membership.organization_id
  where membership.user_id = (select auth.uid()) and membership.status = 'active' and membership.role = 'host'
  for update of membership;
  if not found then raise exception 'host operation is not permitted'; end if;
  if actor.location_verified_at is null or actor.location_verified_by_membership_id is null then raise exception 'verified host profile is required before issuing credentials'; end if;
  if p_purpose is null or not (btrim(p_purpose) = any(actor.allowed_visitor_purposes)) then raise exception 'visit purpose is not allowed'; end if;
  if (select pg_catalog.count(*) from public.invitation_credentials where host_membership_id = actor.id and created_at > issued_at - interval '1 minute') >= 5
    or (select pg_catalog.count(*) from public.invitation_credentials where host_membership_id = actor.id and created_at > issued_at - interval '1 hour') >= 60
  then raise exception 'host credential issuance is rate limited'; end if;
  update public.invitation_credentials set revoked_at = issued_at
  where organization_id = actor.organization_id and host_membership_id = actor.id
    and consumed_at is null and revoked_at is null and expires_at > issued_at;
  insert into public.invitation_credentials(
    organization_id, host_membership_id, token_hash, valid_from, expires_at,
    created_by_membership_id, created_at, purpose, max_companion_count, invitation_kind
  ) values (
    actor.organization_id, actor.id, p_invitation_token_hash, issued_at, issued_at + interval '5 minutes',
    actor.id, issued_at, btrim(p_purpose), actor.max_visitor_companions, 'public_link'
  );
  return query select issued_at + interval '5 minutes', actor.max_visitor_companions::smallint;
end;
$$;

create function public.verify_host_code_v2(p_organization_id uuid, p_code_hash bytea)
returns table(
  verified_attempt_id bigint, verified_host_membership_id uuid,
  verified_host_user_id uuid, verified_host_name text, verified_purpose text
)
language plpgsql security definer set search_path = '' as $$
declare verified record;
begin
  select * into verified from public.verify_host_code(p_organization_id, p_code_hash);
  if not found then return; end if;
  return query
  select verified.verified_attempt_id, verified.verified_host_membership_id,
    verified.verified_host_user_id, verified.verified_host_name, code.purpose
  from public.host_code_attempts attempt
  join public.host_verification_codes code on code.id = attempt.matched_code_id
    and code.organization_id = p_organization_id
  where attempt.id = verified.verified_attempt_id and code.purpose is not null;
end;
$$;

create function public.register_gate_visit_idempotent_v4(
  p_host_membership_id uuid, p_full_name text, p_phone text,
  p_phone_not_provided boolean, p_purpose text, p_group_size smallint,
  p_host_code_attempt_id bigint, p_idempotency_key_hash bytea,
  p_input_fingerprint bytea, p_arrival_mode text, p_gate_id uuid
)
returns table(registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare actor record; trusted_purpose text; result record;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'security' and status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_host_code_attempt_id is not null then
    select code.purpose into trusted_purpose
    from public.host_code_attempts attempt
    join public.host_verification_codes code on code.id = attempt.matched_code_id
      and code.organization_id = attempt.organization_id
    where attempt.id = p_host_code_attempt_id and attempt.organization_id = actor.organization_id
      and attempt.attempted_by_membership_id = actor.id and attempt.succeeded
      and code.host_membership_id = p_host_membership_id and code.purpose is not null;
    if not found or trusted_purpose is distinct from btrim(p_purpose) then
      raise exception 'resident-selected visit reason is invalid or unavailable';
    end if;
  end if;
  select * into result from public.register_gate_visit_idempotent_v3(
    p_host_membership_id, p_full_name, p_phone, p_phone_not_provided,
    p_purpose, p_group_size, p_host_code_attempt_id, p_idempotency_key_hash,
    p_input_fingerprint, p_arrival_mode, p_gate_id
  );
  return query select result.registered_visit_id, result.registered_visit_reference, result.replayed;
end;
$$;

revoke all on function public.issue_resident_host_code(bytea,text) from public, anon, authenticated, service_role;
revoke all on function public.issue_resident_invitation_link(bytea,text) from public, anon, authenticated, service_role;
revoke all on function public.verify_host_code_v2(uuid,bytea) from public, anon, authenticated, service_role;
revoke all on function public.register_gate_visit_idempotent_v4(uuid,text,text,boolean,text,smallint,bigint,bytea,bytea,text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.issue_resident_host_code(bytea,text) to authenticated;
grant execute on function public.issue_resident_invitation_link(bytea,text) to authenticated;
grant execute on function public.verify_host_code_v2(uuid,bytea) to authenticated;
grant execute on function public.register_gate_visit_idempotent_v4(uuid,text,text,boolean,text,smallint,bigint,bytea,bytea,text,uuid) to authenticated;

comment on column public.host_verification_codes.purpose is 'Resident-selected reason carried by a standalone four-digit visitor pass.';
comment on function public.issue_resident_host_code(bytea,text) is 'Issues only a four-digit visitor pass and never revokes an invitation link.';
comment on function public.issue_resident_invitation_link(bytea,text) is 'Issues only a visitor invitation link using the organization companion limit and never revokes a host code.';

commit;
