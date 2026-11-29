-- Resident authorization, visitor declaration, and gate admission are separate
-- facts. QR inspection never changes visit state; only an explicit gate decision
-- may admit, deny, contact the resident, or check a visitor out.

alter table public.invitation_credentials
  add column purpose text,
  add column max_companion_count smallint,
  add column invitation_kind text not null default 'legacy';

alter table public.invitation_credentials
  add constraint invitation_credentials_purpose_length check (
    purpose is null or purpose in (
      'Social visit', 'Business meeting', 'Delivery', 'Maintenance or repairs',
      'Domestic work', 'Event', 'Overnight stay', 'Other'
    )
  ),
  add constraint invitation_credentials_companion_limit check (
    max_companion_count is null or max_companion_count between 0 and 99
  ),
  add constraint invitation_credentials_kind_check check (
    invitation_kind in ('legacy', 'public_link', 'resident_direct')
  );

alter table public.visits
  add column authorization_source text not null default 'legacy',
  add column authorized_companion_count smallint,
  add column declared_companion_count smallint,
  add column admitted_companion_count smallint,
  add column gate_decision text not null default 'pending';

update public.visits
set authorization_source = case
      when entry_method = 'invitation' then 'legacy'
      else 'security_gate'
    end,
    authorized_companion_count = greatest(group_size - 1, 0),
    declared_companion_count = greatest(group_size - 1, 0),
    admitted_companion_count = case when status in ('inside', 'left') then greatest(group_size - 1, 0) end,
    gate_decision = case when status in ('inside', 'left') then 'allowed' else 'pending' end;

-- Flush deferred foreign-key and audit trigger work from the backfill before
-- changing constraints on the same table in this transaction.
set constraints all immediate;

alter table public.visits
  alter column authorized_companion_count set not null,
  alter column declared_companion_count set not null,
  add constraint visits_authorization_source_check check (
    authorization_source in ('legacy', 'public_link', 'resident_direct', 'security_gate')
  ),
  add constraint visits_authorized_companions_check check (authorized_companion_count between 0 and 99),
  add constraint visits_declared_companions_check check (declared_companion_count between 0 and authorized_companion_count),
  add constraint visits_admitted_companions_check check (
    admitted_companion_count is null or admitted_companion_count between 0 and authorized_companion_count
  ),
  add constraint visits_gate_decision_check check (gate_decision in ('pending', 'allowed', 'denied', 'contact_resident'));

alter table public.visits drop constraint visits_status_timestamps_consistent;
alter table public.visits add constraint visits_status_timestamps_consistent check (
  (status in ('expected', 'denied') and checked_in_at is null and checked_in_by_membership_id is null
    and checked_out_at is null and checked_out_by_membership_id is null)
  or (status = 'inside' and checked_in_at is not null and checked_in_by_membership_id is not null
    and checked_out_at is null and checked_out_by_membership_id is null)
  or (status = 'left' and checked_in_at is not null and checked_in_by_membership_id is not null
    and checked_out_at is not null and checked_out_by_membership_id is not null and checked_out_at >= checked_in_at)
);

create table private.visit_gate_decisions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  visit_id uuid not null,
  security_membership_id uuid not null,
  decision text not null,
  reason_category text,
  confidential_note text,
  authorized_companion_count smallint not null,
  declared_companion_count smallint not null,
  admitted_companion_count smallint,
  created_at timestamptz not null default clock_timestamp(),
  constraint visit_gate_decisions_visit_fk foreign key (visit_id, organization_id)
    references public.visits(id, organization_id) on delete restrict,
  constraint visit_gate_decisions_actor_fk foreign key (security_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint visit_gate_decisions_decision_check check (decision in ('allowed', 'denied', 'contact_resident')),
  constraint visit_gate_decisions_reason_check check (
    reason_category is null or reason_category in (
      'resident_unavailable', 'resident_declined', 'identity_concern',
      'access_restriction', 'unexpected_companions', 'other'
    )
  ),
  constraint visit_gate_decisions_note_length check (confidential_note is null or char_length(confidential_note) <= 1000)
);

create index visit_gate_decisions_visit_idx on private.visit_gate_decisions(organization_id, visit_id, created_at desc);
alter table private.visit_gate_decisions enable row level security;
alter table private.visit_gate_decisions force row level security;
revoke all on table private.visit_gate_decisions from public, anon, authenticated;

create table public.resident_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  resident_membership_id uuid not null,
  visit_id uuid not null,
  event_type text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  constraint resident_notifications_resident_fk foreign key (resident_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_notifications_visit_fk foreign key (visit_id, organization_id)
    references public.visits(id, organization_id) on delete restrict,
  constraint resident_notifications_event_check check (
    event_type in ('visitor_arrived', 'contact_requested', 'entry_denied', 'checked_in', 'checked_out', 'companions_reduced')
  ),
  constraint resident_notifications_message_length check (char_length(message) between 1 and 300)
);

create unique index resident_notifications_once_idx
  on public.resident_notifications(visit_id, event_type)
  where event_type in ('visitor_arrived', 'entry_denied', 'checked_in', 'checked_out');
create index resident_notifications_resident_idx
  on public.resident_notifications(resident_membership_id, created_at desc);
alter table public.resident_notifications enable row level security;
alter table public.resident_notifications force row level security;
create policy resident_notifications_select_own on public.resident_notifications for select to authenticated
using (exists (
  select 1 from public.organization_memberships membership
  where membership.id = resident_membership_id and membership.organization_id = resident_notifications.organization_id
    and membership.user_id = (select auth.uid()) and membership.status = 'active' and membership.role = 'host'
));
create policy resident_notifications_update_own on public.resident_notifications for update to authenticated
using (exists (
  select 1 from public.organization_memberships membership
  where membership.id = resident_membership_id and membership.organization_id = resident_notifications.organization_id
    and membership.user_id = (select auth.uid()) and membership.status = 'active' and membership.role = 'host'
)) with check (exists (
  select 1 from public.organization_memberships membership
  where membership.id = resident_membership_id and membership.organization_id = resident_notifications.organization_id
    and membership.user_id = (select auth.uid()) and membership.status = 'active' and membership.role = 'host'
));
revoke all on table public.resident_notifications from public, anon;
grant select, update(read_at) on table public.resident_notifications to authenticated;

create table private.access_restrictions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  full_name text not null,
  normalized_phone text,
  reason_category text not null,
  confidential_note text,
  status text not null default 'under_review',
  starts_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz,
  created_by_membership_id uuid not null,
  approved_by_membership_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint access_restrictions_creator_fk foreign key (created_by_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint access_restrictions_approver_fk foreign key (approved_by_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint access_restrictions_status_check check (status in ('under_review', 'active', 'cleared')),
  constraint access_restrictions_reason_check check (reason_category in ('security_incident', 'resident_request', 'management_decision', 'other')),
  constraint access_restrictions_phone_check check (normalized_phone is null or normalized_phone ~ '^\+[1-9][0-9]{7,14}$'),
  constraint access_restrictions_expiry_check check (expires_at is null or expires_at > starts_at)
);
alter table private.access_restrictions enable row level security;
alter table private.access_restrictions force row level security;
revoke all on table private.access_restrictions from public, anon, authenticated;

create or replace function private.apply_visit_authorization()
returns trigger language plpgsql security definer set search_path = '' as $$
declare credential record;
begin
  if new.entry_method = 'invitation' then
    select purpose, max_companion_count, invitation_kind into credential
    from public.invitation_credentials where id = new.invitation_credential_id;
    if credential.invitation_kind in ('public_link', 'resident_direct') then
      new.authorization_source := credential.invitation_kind;
      new.purpose := credential.purpose;
      new.authorized_companion_count := credential.max_companion_count;
      new.declared_companion_count := least(greatest(new.group_size - 1, 0), credential.max_companion_count);
    else
      new.authorization_source := 'legacy';
      new.authorized_companion_count := greatest(new.group_size - 1, 0);
      new.declared_companion_count := greatest(new.group_size - 1, 0);
    end if;
    new.admitted_companion_count := null;
    new.gate_decision := 'pending';
  else
    new.authorization_source := 'security_gate';
    new.authorized_companion_count := greatest(new.group_size - 1, 0);
    new.declared_companion_count := greatest(new.group_size - 1, 0);
    new.admitted_companion_count := greatest(new.group_size - 1, 0);
    new.gate_decision := 'allowed';
  end if;
  return new;
end;
$$;
create trigger visits_apply_authorization
before insert on public.visits for each row execute function private.apply_visit_authorization();

-- Extend the existing mutation guard with the expected-to-denied transition.
-- The actor is supplied through a transaction-local setting by the trusted
-- gate-decision function and is never accepted from browser input.
create or replace function private.enforce_visit_mutation()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  consumed_credential uuid;
  organization_mode public.organization_entry_mode;
  denial_actor uuid;
begin
  new.purpose := btrim(new.purpose);
  if tg_op = 'INSERT' then
    new.registered_at := clock_timestamp(); new.updated_at := new.registered_at;
    select organization.entry_mode into organization_mode from public.organizations organization where organization.id = new.organization_id;
    if organization_mode is null
      or (new.entry_method = 'invitation' and organization_mode = 'direct_gate_only')
      or (new.entry_method <> 'invitation' and organization_mode = 'invitation_only') then
      raise exception 'visit entry method is not enabled for this organization';
    end if;
    if not private.membership_has_role(new.host_membership_id, new.organization_id, array['host'::public.organization_role]) then
      raise exception 'visit host is not active and authorized';
    end if;
    if new.entry_method = 'invitation' then
      if new.status <> 'expected' then raise exception 'invitation visits must begin in expected status'; end if;
      new.created_by_membership_id := null; new.checked_in_at := null; new.checked_in_by_membership_id := null;
      new.checked_out_at := null; new.checked_out_by_membership_id := null;
      update public.invitation_credentials credential set consumed_at = new.registered_at
      where credential.id = new.invitation_credential_id and credential.organization_id = new.organization_id
        and credential.host_membership_id = new.host_membership_id and credential.valid_from <= new.registered_at
        and credential.expires_at > new.registered_at and credential.consumed_at is null and credential.revoked_at is null
      returning credential.id into consumed_credential;
      if consumed_credential is null then raise exception 'invitation credential is invalid or unavailable'; end if;
    else
      if not private.membership_has_role(new.created_by_membership_id, new.organization_id, array['security'::public.organization_role]) then
        raise exception 'direct registration requires active security staff';
      end if;
      if new.entry_method = 'host_verified' and not exists (
        select 1 from public.host_code_attempts verification
        join public.host_verification_codes code on code.id = verification.matched_code_id and code.organization_id = verification.organization_id
        where verification.id = new.host_code_attempt_id and verification.organization_id = new.organization_id
          and verification.attempted_by_membership_id = new.created_by_membership_id and verification.succeeded = true
          and verification.attempted_at >= new.registered_at - interval '10 minutes'
          and verification.attempted_at <= new.registered_at and code.host_membership_id = new.host_membership_id
      ) then raise exception 'host verification is invalid or unavailable'; end if;
      new.status := 'inside'; new.checked_in_at := new.registered_at; new.checked_in_by_membership_id := new.created_by_membership_id;
      new.checked_out_at := null; new.checked_out_by_membership_id := null;
    end if;
    return new;
  end if;
  if new.id <> old.id or new.organization_id <> old.organization_id or new.visit_reference <> old.visit_reference
    or new.visitor_id <> old.visitor_id or new.host_membership_id <> old.host_membership_id or new.entry_method <> old.entry_method
    or new.invitation_credential_id is distinct from old.invitation_credential_id
    or new.host_code_attempt_id is distinct from old.host_code_attempt_id
    or new.created_by_membership_id is distinct from old.created_by_membership_id or new.registered_at <> old.registered_at then
    raise exception 'visit identity fields are immutable';
  end if;
  if old.status = 'expected' and new.status = 'inside' then
    if not private.membership_has_role(new.checked_in_by_membership_id, new.organization_id, array['security'::public.organization_role]) then
      raise exception 'check-in requires active security staff';
    end if;
    new.checked_in_at := clock_timestamp(); new.checked_out_at := null; new.checked_out_by_membership_id := null;
  elsif old.status = 'expected' and new.status = 'denied' then
    denial_actor := nullif(pg_catalog.current_setting('movmak.denial_actor', true), '')::uuid;
    if not private.membership_has_role(denial_actor, new.organization_id, array['security'::public.organization_role]) then
      raise exception 'denial requires active security staff';
    end if;
    new.checked_in_at := null; new.checked_in_by_membership_id := null; new.checked_out_at := null; new.checked_out_by_membership_id := null;
  elsif old.status = 'inside' and new.status = 'left' then
    if not private.membership_has_role(new.checked_out_by_membership_id, new.organization_id, array['security'::public.organization_role]) then
      raise exception 'checkout requires active security staff';
    end if;
    new.checked_in_at := old.checked_in_at; new.checked_in_by_membership_id := old.checked_in_by_membership_id;
    new.checked_out_at := clock_timestamp();
  elsif new.status = old.status then
    if (new.purpose <> old.purpose or new.group_size <> old.group_size)
      and pg_catalog.current_setting('movmak.authorized_visit_correction', true) is distinct from 'on' then
      raise exception 'visit corrections require an authorized correction operation';
    end if;
    new.checked_in_at := old.checked_in_at; new.checked_in_by_membership_id := old.checked_in_by_membership_id;
    new.checked_out_at := old.checked_out_at; new.checked_out_by_membership_id := old.checked_out_by_membership_id;
  else
    raise exception 'invalid visit status transition';
  end if;
  new.updated_at := clock_timestamp(); return new;
end;
$$;
create or replace function public.issue_host_credentials_v2(
  p_invitation_token_hash bytea, p_host_code_hash bytea,
  p_purpose text, p_max_companion_count smallint
)
returns table (invitation_expires_at timestamptz, host_code_expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare result record;
begin
  if p_purpose not in ('Social visit', 'Business meeting', 'Delivery', 'Maintenance or repairs', 'Domestic work', 'Event', 'Overnight stay', 'Other')
    or p_max_companion_count not between 0 and 99 then
    raise exception 'invitation authorization is invalid';
  end if;
  select * into result from public.issue_host_credentials(p_invitation_token_hash, p_host_code_hash);
  update public.invitation_credentials
  set purpose = btrim(p_purpose), max_companion_count = p_max_companion_count, invitation_kind = 'public_link'
  where token_hash = p_invitation_token_hash and consumed_at is null and revoked_at is null;
  return query select result.invitation_expires_at, result.host_code_expires_at;
end;
$$;

create or replace function public.register_resident_expected_visit_v2(
  p_full_name text, p_phone text, p_purpose text, p_qr_token_hash bytea,
  p_idempotency_key_hash bytea, p_input_fingerprint bytea, p_companion_count smallint default 0
)
returns table (registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare result record;
begin
  if p_purpose not in ('Social visit', 'Business meeting', 'Delivery', 'Maintenance or repairs', 'Domestic work', 'Event', 'Overnight stay', 'Other') then
    raise exception 'visit purpose is invalid';
  end if;
  if p_companion_count not between 0 and 99 then raise exception 'companion authorization is invalid'; end if;
  select * into result from public.register_resident_expected_visit(
    p_full_name, p_phone, p_purpose, p_qr_token_hash, p_idempotency_key_hash, p_input_fingerprint,
    (p_companion_count + 1)::smallint
  );
  update public.invitation_credentials set purpose = btrim(p_purpose),
    max_companion_count = p_companion_count, invitation_kind = 'resident_direct'
  where id = (select invitation_credential_id from public.visits where id = result.registered_visit_id);
  update public.visits set authorization_source = 'resident_direct',
    authorized_companion_count = p_companion_count, declared_companion_count = p_companion_count
  where id = result.registered_visit_id;
  return query select result.registered_visit_id, result.registered_visit_reference, result.replayed;
end;
$$;

create or replace function public.register_invited_visit_v2(
  p_invitation_token_hash bytea, p_full_name text, p_phone text,
  p_qr_token_hash bytea, p_idempotency_key_hash bytea,
  p_input_fingerprint bytea, p_declared_companion_count smallint default 0
)
returns table (registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare credential record; result record;
begin
  select purpose, max_companion_count into credential from public.invitation_credentials
  where token_hash = p_invitation_token_hash;
  if credential.purpose is null or credential.max_companion_count is null
    or p_declared_companion_count not between 0 and credential.max_companion_count then
    raise exception 'declared companion count exceeds the resident authorization';
  end if;
  select * into result from public.register_invited_visit_idempotent(
    p_invitation_token_hash, p_full_name, p_phone, credential.purpose, p_qr_token_hash,
    p_idempotency_key_hash, p_input_fingerprint, (p_declared_companion_count + 1)::smallint
  );
  return query select result.registered_visit_id, result.registered_visit_reference, result.replayed;
end;
$$;

drop function public.preview_visit_by_qr(bytea);
create function public.preview_visit_by_qr(p_qr_token_hash bytea)
returns table (
  visit_id uuid, visit_reference text, visitor_name text, visitor_phone text,
  host_name text, host_phone text, host_address text, purpose text,
  group_size smallint, visit_status public.visit_status, authorization_source text,
  authorized_companion_count smallint, declared_companion_count smallint,
  admitted_companion_count smallint, possible_restriction_match boolean
)
language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_qr_token_hash is null or octet_length(p_qr_token_hash) <> 32 then return; end if;
  return query
  select visit.id, visit.visit_reference, visitor.full_name, visitor.phone,
    coalesce(profile.full_name, 'Organization host'), profile.phone, profile.address,
    visit.purpose, visit.group_size, visit.status, visit.authorization_source,
    visit.authorized_companion_count, visit.declared_companion_count,
    visit.admitted_companion_count,
    exists(select 1 from private.access_restrictions restriction
      where restriction.organization_id = visit.organization_id and restriction.status = 'active'
        and restriction.starts_at <= clock_timestamp()
        and (restriction.expires_at is null or restriction.expires_at > clock_timestamp())
        and (lower(btrim(restriction.full_name)) = lower(btrim(visitor.full_name))
          or (restriction.normalized_phone is not null and restriction.normalized_phone = visitor.phone)))
  from public.visit_qr_credentials qr
  join public.visits visit on visit.id = qr.visit_id and visit.organization_id = qr.organization_id
  join public.visitors visitor on visitor.id = visit.visitor_id and visitor.organization_id = visit.organization_id
  join public.organization_memberships actor on actor.organization_id = visit.organization_id
    and actor.user_id = (select auth.uid()) and actor.status = 'active' and actor.role = 'security'
  join public.organization_memberships host on host.id = visit.host_membership_id and host.organization_id = visit.organization_id
  left join public.user_profiles profile on profile.user_id = host.user_id
  where qr.token_hash = p_qr_token_hash and qr.revoked_at is null
    and (qr.expires_at is null or qr.expires_at > clock_timestamp())
    and visit.status in ('expected', 'inside');
end;
$$;

create function public.record_visitor_arrival(p_qr_token_hash bytea)
returns boolean language plpgsql security definer set search_path = '' as $$
declare target record;
begin
  select visit.id, visit.organization_id, visit.host_membership_id, visit.visit_reference into target
  from public.visit_qr_credentials qr join public.visits visit on visit.id = qr.visit_id and visit.organization_id = qr.organization_id
  join public.organization_memberships actor on actor.organization_id = visit.organization_id
    and actor.user_id = (select auth.uid()) and actor.status = 'active' and actor.role = 'security'
  where qr.token_hash = p_qr_token_hash and qr.revoked_at is null and visit.status = 'expected';
  if not found then return false; end if;
  insert into public.resident_notifications(organization_id, resident_membership_id, visit_id, event_type, message)
  values(target.organization_id, target.host_membership_id, target.id, 'visitor_arrived', target.visit_reference || ' is at the gate.')
  on conflict do nothing;
  return true;
end;
$$;

drop function public.get_currently_inside();
create function public.get_currently_inside()
returns table (
  visit_id uuid, visit_reference text, visitor_name text, host_name text,
  host_phone text, host_address text, purpose text, group_size smallint,
  checked_in_at timestamptz, authorization_source text,
  authorized_companion_count smallint, declared_companion_count smallint,
  admitted_companion_count smallint
)
language sql stable security definer set search_path = '' as $$
  select visit.id, visit.visit_reference, visitor.full_name,
    coalesce(profile.full_name, 'Organization host'), profile.phone, profile.address,
    visit.purpose, visit.group_size, visit.checked_in_at, visit.authorization_source,
    visit.authorized_companion_count, visit.declared_companion_count, visit.admitted_companion_count
  from public.organization_memberships actor
  join public.visits visit on visit.organization_id = actor.organization_id and visit.status = 'inside'
  join public.visitors visitor on visitor.id = visit.visitor_id and visitor.organization_id = visit.organization_id
  join public.organization_memberships host on host.id = visit.host_membership_id and host.organization_id = visit.organization_id
  left join public.user_profiles profile on profile.user_id = host.user_id
  where actor.user_id = (select auth.uid()) and actor.status = 'active' and actor.role = 'security'
  order by visit.checked_in_at desc;
$$;

create function public.decide_visit_by_qr(
  p_qr_token_hash bytea, p_decision text, p_admitted_companion_count smallint default null,
  p_reason_category text default null, p_confidential_note text default null
)
returns table (decided_visit_id uuid, decided_visit_reference text, resulting_status public.visit_status)
language plpgsql security definer set search_path = '' as $$
declare target record; actor record; event_name text; notification_message text;
begin
  if p_decision not in ('allowed', 'denied', 'contact_resident') then raise exception 'gate decision is invalid'; end if;
  select membership.id, membership.organization_id into actor from public.organization_memberships membership
  where membership.user_id = (select auth.uid()) and membership.status = 'active' and membership.role = 'security';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  select visit.*, qr.id as qr_id into target from public.visit_qr_credentials qr
  join public.visits visit on visit.id = qr.visit_id and visit.organization_id = qr.organization_id
  where qr.token_hash = p_qr_token_hash and qr.revoked_at is null
    and (qr.expires_at is null or qr.expires_at > clock_timestamp())
    and visit.organization_id = actor.organization_id and visit.status = 'expected'
  for update of qr, visit;
  if not found then raise exception 'visit credential is invalid or unavailable'; end if;

  if p_decision = 'allowed' then
    if p_admitted_companion_count is null or p_admitted_companion_count not between 0 and target.authorized_companion_count then
      raise exception 'admitted companions exceed the resident authorization';
    end if;
    if exists(select 1 from private.access_restrictions restriction
      join public.visitors visitor on visitor.id = target.visitor_id and visitor.organization_id = target.organization_id
      where restriction.organization_id = target.organization_id and restriction.status = 'active'
        and restriction.starts_at <= clock_timestamp() and (restriction.expires_at is null or restriction.expires_at > clock_timestamp())
        and (lower(btrim(restriction.full_name)) = lower(btrim(visitor.full_name))
          or (restriction.normalized_phone is not null and restriction.normalized_phone = visitor.phone)))
      and char_length(coalesce(btrim(p_confidential_note), '')) < 10 then
      raise exception 'a possible restriction match requires a review note';
    end if;
    update public.visits set status = 'inside', checked_in_by_membership_id = actor.id,
      group_size = p_admitted_companion_count + 1, admitted_companion_count = p_admitted_companion_count,
      gate_decision = 'allowed' where id = target.id;
    update public.visit_qr_credentials set last_used_at = clock_timestamp() where id = target.qr_id;
    event_name := 'checked_in'; notification_message := target.visit_reference || ' was checked in.';
  elsif p_decision = 'denied' then
    if p_reason_category not in ('resident_unavailable', 'resident_declined', 'identity_concern', 'access_restriction', 'unexpected_companions', 'other') then
      raise exception 'a controlled denial reason is required';
    end if;
    perform pg_catalog.set_config('movmak.denial_actor', actor.id::text, true);
    update public.visits set status = 'denied', gate_decision = 'denied' where id = target.id;
    update public.visit_qr_credentials set revoked_at = clock_timestamp() where id = target.qr_id;
    event_name := 'entry_denied'; notification_message := target.visit_reference || ' was denied entry by Security.';
  else
    update public.visits set gate_decision = 'contact_resident' where id = target.id;
    event_name := 'contact_requested'; notification_message := 'Security requested contact about ' || target.visit_reference || '.';
  end if;

  insert into private.visit_gate_decisions(organization_id, visit_id, security_membership_id, decision,
    reason_category, confidential_note, authorized_companion_count, declared_companion_count, admitted_companion_count)
  values(target.organization_id, target.id, actor.id, p_decision, p_reason_category, nullif(btrim(p_confidential_note), ''),
    target.authorized_companion_count, target.declared_companion_count,
    case when p_decision = 'allowed' then p_admitted_companion_count end);
  insert into public.resident_notifications(organization_id, resident_membership_id, visit_id, event_type, message)
  values(target.organization_id, target.host_membership_id, target.id, event_name, notification_message)
  on conflict do nothing;
  if p_decision = 'allowed' and p_admitted_companion_count < target.declared_companion_count then
    insert into public.resident_notifications(organization_id, resident_membership_id, visit_id, event_type, message)
    values(target.organization_id, target.host_membership_id, target.id, 'companions_reduced',
      'Security admitted fewer companions than declared for ' || target.visit_reference || '.');
  end if;
  perform private.write_audit_event(target.organization_id, 'visit.gate_' || p_decision, 'visits', target.id,
    'authenticated_user', actor.id, jsonb_build_object('reason_category', p_reason_category,
      'authorized_companions', target.authorized_companion_count, 'declared_companions', target.declared_companion_count,
      'admitted_companions', p_admitted_companion_count));
  return query select target.id, target.visit_reference,
    case p_decision when 'allowed' then 'inside'::public.visit_status when 'denied' then 'denied'::public.visit_status else 'expected'::public.visit_status end;
end;
$$;

create function public.check_out_visit_v2(p_visit_id uuid)
returns table (checked_out_visit_id uuid, checked_out_visit_reference text)
language plpgsql security definer set search_path = '' as $$
declare result record; target record;
begin
  select organization_id, host_membership_id, visit_reference into target
  from public.visits where id = p_visit_id and status = 'inside';
  if not found then raise exception 'visit is not available for checkout'; end if;
  select * into result from public.check_out_visit(p_visit_id);
  insert into public.resident_notifications(organization_id, resident_membership_id, visit_id, event_type, message)
  values(target.organization_id, target.host_membership_id, p_visit_id, 'checked_out', target.visit_reference || ' was checked out.')
  on conflict do nothing;
  return query select result.checked_out_visit_id, result.checked_out_visit_reference;
end;
$$;

-- The existing correction endpoint now changes actual admission only. It can
-- never rewrite the resident's authorization or exceed it.
create or replace function public.update_visit_companions(p_visit_id uuid, p_companion_count smallint)
returns smallint language plpgsql security definer set search_path = '' as $$
declare actor record; target record; new_group_size smallint;
begin
  if p_companion_count is null or p_companion_count not between 0 and 99 then raise exception 'companion count is invalid'; end if;
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and status = 'active' and role = 'security' for update;
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  select id, group_size, status, authorization_source, authorized_companion_count into target from public.visits
  where id = p_visit_id and organization_id = actor.organization_id for update;
  if not found or target.status <> 'inside' then raise exception 'visit is not available for an admission correction'; end if;
  if target.authorization_source = 'resident_direct' then raise exception 'resident-direct authorization cannot be edited'; end if;
  if target.authorization_source <> 'security_gate' and p_companion_count > target.authorized_companion_count then
    raise exception 'companion count exceeds resident authorization';
  end if;
  new_group_size := p_companion_count + 1;
  perform pg_catalog.set_config('movmak.authorized_visit_correction', 'on', true);
  update public.visits set group_size = new_group_size,
    authorized_companion_count = case when target.authorization_source = 'security_gate' then p_companion_count else authorized_companion_count end,
    declared_companion_count = case when target.authorization_source = 'security_gate' then p_companion_count else declared_companion_count end,
    admitted_companion_count = p_companion_count where id = target.id;
  perform private.write_audit_event(actor.organization_id, 'visit.companions_updated', 'visits', target.id,
    'authenticated_user', actor.id, jsonb_build_object('previous_companion_count', target.group_size - 1,
      'admitted_companion_count', p_companion_count, 'authorized_companion_count', target.authorized_companion_count));
  return new_group_size;
end;
$$;

revoke all on function public.issue_host_credentials_v2(bytea, bytea, text, smallint) from public, anon, authenticated, service_role;
revoke all on function public.register_resident_expected_visit_v2(text, text, text, bytea, bytea, bytea, smallint) from public, anon, authenticated, service_role;
revoke all on function public.register_invited_visit_v2(bytea, text, text, bytea, bytea, bytea, smallint) from public, anon, authenticated, service_role;
revoke all on function public.preview_visit_by_qr(bytea) from public, anon, authenticated, service_role;
revoke all on function public.record_visitor_arrival(bytea) from public, anon, authenticated, service_role;
revoke all on function public.decide_visit_by_qr(bytea, text, smallint, text, text) from public, anon, authenticated, service_role;
revoke all on function public.check_out_visit_v2(uuid) from public, anon, authenticated, service_role;
revoke all on function public.get_currently_inside() from public, anon, authenticated, service_role;

grant execute on function public.issue_host_credentials_v2(bytea, bytea, text, smallint) to authenticated;
grant execute on function public.register_resident_expected_visit_v2(text, text, text, bytea, bytea, bytea, smallint) to authenticated;
grant execute on function public.register_invited_visit_v2(bytea, text, text, bytea, bytea, bytea, smallint) to service_role;
grant execute on function public.preview_visit_by_qr(bytea) to authenticated;
grant execute on function public.record_visitor_arrival(bytea) to authenticated;
grant execute on function public.get_currently_inside() to authenticated;
grant execute on function public.decide_visit_by_qr(bytea, text, smallint, text, text) to authenticated;
grant execute on function public.check_out_visit_v2(uuid) to authenticated;
