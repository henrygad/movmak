-- Resident access is deliberately separate from visitor visits. A temporary
-- pass proves possession of an approved resident account; Security still
-- decides whether to record entry, exit, or denied access.

create table public.organization_gates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint organization_gates_id_org_unique unique (id, organization_id),
  constraint organization_gates_name_length check (char_length(btrim(name)) between 2 and 80)
);

create unique index organization_gates_name_unique
  on public.organization_gates(organization_id, lower(name));

insert into public.organization_gates(organization_id, name)
select id, 'Main gate' from public.organizations;

create function private.create_default_organization_gate()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.organization_gates(organization_id, name)
  values (new.id, 'Main gate');
  return new;
end;
$$;

create trigger organizations_create_default_gate
after insert on public.organizations
for each row execute function private.create_default_organization_gate();

create table private.resident_access_credentials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  resident_membership_id uuid not null,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  code_hash bytea not null check (octet_length(code_hash) = 32),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by_security_membership_id uuid,
  revoked_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  constraint resident_access_credentials_resident_fk
    foreign key (resident_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_access_credentials_user_fk
    foreign key (used_by_security_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_access_credentials_expiry check (
    expires_at > created_at and expires_at <= created_at + interval '5 minutes 5 seconds'
  ),
  constraint resident_access_credentials_use_consistent check (
    (used_at is null and used_by_security_membership_id is null)
    or (used_at is not null and used_by_security_membership_id is not null)
  )
);

create index resident_access_credentials_member_idx
  on private.resident_access_credentials(resident_membership_id, created_at desc);
create index resident_access_credentials_code_idx
  on private.resident_access_credentials(organization_id, code_hash, expires_at desc);

create table private.resident_access_code_attempts (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  security_membership_id uuid not null,
  matched_credential_id uuid references private.resident_access_credentials(id) on delete restrict,
  succeeded boolean not null,
  attempted_at timestamptz not null default clock_timestamp(),
  constraint resident_access_code_attempts_security_fk
    foreign key (security_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict
);

create index resident_access_code_attempts_actor_idx
  on private.resident_access_code_attempts(security_membership_id, attempted_at desc);

create table private.resident_access_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  resident_membership_id uuid not null,
  security_membership_id uuid not null,
  gate_id uuid not null,
  credential_id uuid references private.resident_access_credentials(id) on delete restrict,
  direction text not null check (direction in ('entry', 'exit', 'denied')),
  review_note text,
  possible_restriction_match boolean not null default false,
  corrects_event_id uuid references private.resident_access_events(id) on delete restrict,
  occurred_at timestamptz not null default clock_timestamp(),
  constraint resident_access_events_resident_fk
    foreign key (resident_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_access_events_security_fk
    foreign key (security_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_access_events_gate_fk
    foreign key (gate_id, organization_id)
    references public.organization_gates(id, organization_id) on delete restrict,
  constraint resident_access_events_note_length check (
    review_note is null or char_length(btrim(review_note)) between 3 and 1000
  ),
  constraint resident_access_events_correction_consistent check (
    (corrects_event_id is null and credential_id is not null)
    or (corrects_event_id is not null and credential_id is null and review_note is not null)
  )
);

create unique index resident_access_events_one_correction
  on private.resident_access_events(corrects_event_id)
  where corrects_event_id is not null;
create index resident_access_events_member_idx
  on private.resident_access_events(organization_id, resident_membership_id, occurred_at desc);
create index resident_access_events_org_idx
  on private.resident_access_events(organization_id, occurred_at desc);

create table public.resident_vehicles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  household_id uuid not null,
  registered_by_membership_id uuid not null,
  plate_display text not null,
  plate_normalized text not null,
  make text not null,
  model text not null,
  color text not null,
  vehicle_type text not null,
  status text not null default 'pending',
  verified_by_security_membership_id uuid,
  verified_at timestamptz,
  review_note text,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint resident_vehicles_id_org_unique unique (id, organization_id),
  constraint resident_vehicles_household_fk
    foreign key (household_id, organization_id)
    references public.residential_households(id, organization_id) on delete restrict,
  constraint resident_vehicles_registrant_fk
    foreign key (registered_by_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_vehicles_verifier_fk
    foreign key (verified_by_security_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_vehicles_plate_check check (
    char_length(plate_display) between 3 and 24
    and plate_normalized ~ '^[A-Z0-9]{3,18}$'
  ),
  constraint resident_vehicles_detail_lengths check (
    char_length(btrim(make)) between 2 and 60
    and char_length(btrim(model)) between 1 and 60
    and char_length(btrim(color)) between 2 and 40
  ),
  constraint resident_vehicles_type_check check (
    vehicle_type in ('car', 'suv', 'van', 'bus', 'motorcycle', 'tricycle', 'truck', 'other')
  ),
  constraint resident_vehicles_status_check check (
    status in ('pending', 'verified', 'rejected', 'inactive', 'sold', 'stolen')
  ),
  constraint resident_vehicles_verification_consistent check (
    (status = 'verified' and verified_by_security_membership_id is not null and verified_at is not null)
    or (status <> 'verified')
  ),
  constraint resident_vehicles_note_length check (
    review_note is null or char_length(btrim(review_note)) between 3 and 500
  )
);

create unique index resident_vehicles_active_plate_unique
  on public.resident_vehicles(organization_id, plate_normalized)
  where status in ('pending', 'verified');
create index resident_vehicles_household_idx
  on public.resident_vehicles(household_id, created_at desc);
create index resident_vehicles_review_idx
  on public.resident_vehicles(organization_id, status, updated_at desc);

alter table public.organization_gates enable row level security;
alter table public.organization_gates force row level security;
alter table private.resident_access_credentials enable row level security;
alter table private.resident_access_credentials force row level security;
alter table private.resident_access_code_attempts enable row level security;
alter table private.resident_access_code_attempts force row level security;
alter table private.resident_access_events enable row level security;
alter table private.resident_access_events force row level security;
alter table public.resident_vehicles enable row level security;
alter table public.resident_vehicles force row level security;

revoke all on public.organization_gates from public, anon, authenticated, service_role;
revoke all on private.resident_access_credentials from public, anon, authenticated, service_role;
revoke all on private.resident_access_code_attempts from public, anon, authenticated, service_role;
revoke all on private.resident_access_events from public, anon, authenticated, service_role;
revoke all on public.resident_vehicles from public, anon, authenticated, service_role;

create trigger resident_access_code_attempts_append_only
before update or delete on private.resident_access_code_attempts
for each row execute function private.prevent_immutable_log_mutation();

create trigger resident_access_events_append_only
before update or delete on private.resident_access_events
for each row execute function private.prevent_immutable_log_mutation();

create function private.current_membership(p_role public.organization_role default null)
returns table (membership_id uuid, organization_id uuid)
language sql stable security definer set search_path = '' as $$
  select membership.id, membership.organization_id
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.status = 'active'
    and (p_role is null or membership.role = p_role)
  limit 1;
$$;

create function public.issue_resident_access_credential(p_token_hash bytea, p_code_hash bytea)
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

  update private.resident_access_credentials
  set revoked_at = clock_timestamp()
  where resident_membership_id = actor.id and used_at is null
    and revoked_at is null and expires_at > clock_timestamp();

  expiry := clock_timestamp() + interval '5 minutes';
  insert into private.resident_access_credentials(
    organization_id, resident_membership_id, token_hash, code_hash, expires_at
  ) values (actor.organization_id, actor.id, p_token_hash, p_code_hash, expiry)
  returning id into created_id;
  return query select created_id, expiry;
end;
$$;

create function public.check_my_resident_access_credential(p_token_hash bytea, p_code_hash bytea)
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
    and credential.code_hash = p_code_hash
    and credential.expires_at > statement_timestamp()
    and credential.used_at is null and credential.revoked_at is null;
$$;

create function private.preview_resident_access_credential(p_credential_id uuid, p_organization_id uuid)
returns table (
  credential_id uuid, resident_membership_id uuid, resident_name text,
  member_kind text, resident_address text, expires_at timestamptz,
  last_direction text, last_event_at timestamptz, possible_restriction_match boolean
)
language sql stable security definer set search_path = '' as $$
  select credential.id, membership.id,
    coalesce(profile.full_name, 'Resident'),
    household_member.member_kind,
    concat_ws(', ', household.house_number, household.flat_unit, household.area_zone),
    credential.expires_at,
    last_event.direction, last_event.occurred_at,
    exists (
      select 1 from private.access_restrictions restriction
      where restriction.organization_id = credential.organization_id
        and restriction.status = 'active'
        and restriction.starts_at <= statement_timestamp()
        and (restriction.expires_at is null or restriction.expires_at > statement_timestamp())
        and lower(btrim(restriction.full_name)) = lower(btrim(coalesce(profile.full_name, '')))
        and (restriction.normalized_phone is null or restriction.normalized_phone = profile.verified_phone_e164)
    )
  from private.resident_access_credentials credential
  join public.organization_memberships membership
    on membership.id = credential.resident_membership_id
   and membership.organization_id = credential.organization_id
   and membership.role = 'host' and membership.status = 'active'
  join public.user_profiles profile on profile.user_id = membership.user_id
  join public.residential_household_members household_member
    on household_member.membership_id = membership.id
   and household_member.organization_id = membership.organization_id
   and household_member.status = 'active'
  join public.residential_households household
    on household.id = household_member.household_id
   and household.organization_id = membership.organization_id
   and household.status = 'active'
  left join lateral (
    select event.direction, event.occurred_at
    from private.resident_access_events event
    where event.organization_id = credential.organization_id
      and event.resident_membership_id = credential.resident_membership_id
      and event.direction in ('entry', 'exit')
    order by event.occurred_at desc, event.id desc limit 1
  ) last_event on true
  where credential.id = p_credential_id
    and credential.organization_id = p_organization_id
    and credential.expires_at > statement_timestamp()
    and credential.used_at is null and credential.revoked_at is null;
$$;

create function public.preview_resident_access_by_qr(p_token_hash bytea)
returns table (
  credential_id uuid, resident_membership_id uuid, resident_name text,
  member_kind text, resident_address text, expires_at timestamptz,
  last_direction text, last_event_at timestamptz, possible_restriction_match boolean
)
language plpgsql security definer set search_path = '' as $$
declare actor record; matched_id uuid;
begin
  select * into actor from private.current_membership('security');
  if not found then raise exception 'resident access verification is not permitted' using errcode = '42501'; end if;
  select credential.id into matched_id
  from private.resident_access_credentials credential
  where credential.organization_id = actor.organization_id
    and credential.token_hash = p_token_hash
    and credential.expires_at > clock_timestamp()
    and credential.used_at is null and credential.revoked_at is null;
  if not found then return; end if;
  return query select * from private.preview_resident_access_credential(matched_id, actor.organization_id);
end;
$$;

create function public.preview_resident_access_by_code(p_code_hash bytea)
returns table (
  credential_id uuid, resident_membership_id uuid, resident_name text,
  member_kind text, resident_address text, expires_at timestamptz,
  last_direction text, last_event_at timestamptz, possible_restriction_match boolean
)
language plpgsql security definer set search_path = '' as $$
declare actor record; matched_id uuid;
begin
  select * into actor from private.current_membership('security');
  if not found then raise exception 'resident access verification is not permitted' using errcode = '42501'; end if;
  if (
    select count(*) from private.resident_access_code_attempts attempt
    where attempt.security_membership_id = actor.membership_id
      and attempt.attempted_at > clock_timestamp() - interval '5 minutes'
  ) >= 20 then
    raise exception 'resident code verification is temporarily rate limited';
  end if;
  select credential.id into matched_id
  from private.resident_access_credentials credential
  where credential.organization_id = actor.organization_id
    and credential.code_hash = p_code_hash
    and credential.expires_at > clock_timestamp()
    and credential.used_at is null and credential.revoked_at is null
  limit 1;
  insert into private.resident_access_code_attempts(
    organization_id, security_membership_id, matched_credential_id, succeeded
  ) values (actor.organization_id, actor.membership_id, matched_id, matched_id is not null);
  if matched_id is null then return; end if;
  return query select * from private.preview_resident_access_credential(matched_id, actor.organization_id);
end;
$$;

create function public.list_organization_gates()
returns table (gate_id uuid, gate_name text, is_active boolean)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select * from private.current_membership(null)
  )
  select gate.id, gate.name, gate.is_active
  from public.organization_gates gate join actor using (organization_id)
  where exists (
    select 1 from public.organization_memberships membership
    where membership.id = actor.membership_id and membership.role in ('admin', 'security')
  )
  order by gate.is_active desc, gate.name;
$$;

create function public.manage_organization_gate(p_gate_id uuid, p_name text, p_is_active boolean default true)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor record; managed_id uuid;
begin
  select * into actor from private.current_membership('admin');
  if not found then raise exception 'gate management is not permitted' using errcode = '42501'; end if;
  p_name := btrim(p_name);
  if char_length(p_name) not between 2 and 80 then raise exception 'gate name is invalid'; end if;
  if p_gate_id is null then
    insert into public.organization_gates(organization_id, name, is_active)
    values(actor.organization_id, p_name, true) returning id into managed_id;
  else
    select id into managed_id from public.organization_gates
    where id = p_gate_id and organization_id = actor.organization_id for update;
    if not found then raise exception 'gate is unavailable'; end if;
    if not p_is_active and not exists (
      select 1 from public.organization_gates
      where organization_id = actor.organization_id and id <> p_gate_id and is_active
    ) then raise exception 'at least one gate must remain active'; end if;
    update public.organization_gates set name = p_name, is_active = p_is_active,
      updated_at = clock_timestamp() where id = managed_id;
  end if;
  perform private.write_audit_event(actor.organization_id, 'organization_gate.saved',
    'organization_gates', managed_id, 'authenticated_user', actor.membership_id,
    jsonb_build_object('name', p_name, 'is_active', p_is_active));
  return managed_id;
end;
$$;

create function public.record_resident_access(
  p_credential_id uuid, p_direction text, p_gate_id uuid, p_review_note text default null
)
returns table (access_event_id uuid, recorded_direction text, recorded_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare actor record; credential record; resident record; latest record;
  restriction_match boolean; created_id uuid; event_time timestamptz;
begin
  select * into actor from private.current_membership('security');
  if not found then raise exception 'resident access recording is not permitted' using errcode = '42501'; end if;
  if p_direction not in ('entry', 'exit', 'denied') then raise exception 'access direction is invalid'; end if;
  p_review_note := nullif(btrim(p_review_note), '');
  if p_review_note is not null and char_length(p_review_note) > 1000 then raise exception 'review note is too long'; end if;
  if not exists (
    select 1 from public.organization_gates gate
    where gate.id = p_gate_id and gate.organization_id = actor.organization_id and gate.is_active
  ) then raise exception 'gate is unavailable'; end if;

  select * into credential from private.resident_access_credentials
  where id = p_credential_id and organization_id = actor.organization_id for update;
  if not found or credential.expires_at <= clock_timestamp()
    or credential.used_at is not null or credential.revoked_at is not null then
    raise exception 'resident pass is expired, used, or unavailable';
  end if;

  select membership.id, profile.full_name, profile.verified_phone_e164 into resident
  from public.organization_memberships membership
  join public.user_profiles profile on profile.user_id = membership.user_id
  join public.residential_household_members household_member
    on household_member.membership_id = membership.id and household_member.status = 'active'
  join public.residential_households household
    on household.id = household_member.household_id and household.status = 'active'
  where membership.id = credential.resident_membership_id
    and membership.organization_id = actor.organization_id
    and membership.role = 'host' and membership.status = 'active';
  if not found then raise exception 'resident access is inactive'; end if;

  select event.direction, event.occurred_at into latest
  from private.resident_access_events event
  where event.organization_id = actor.organization_id
    and event.resident_membership_id = resident.id
    and event.direction in ('entry', 'exit')
  order by event.occurred_at desc, event.id desc limit 1;

  restriction_match := exists (
    select 1 from private.access_restrictions restriction
    where restriction.organization_id = actor.organization_id
      and restriction.status = 'active' and restriction.starts_at <= clock_timestamp()
      and (restriction.expires_at is null or restriction.expires_at > clock_timestamp())
      and lower(btrim(restriction.full_name)) = lower(btrim(coalesce(resident.full_name, '')))
      and (restriction.normalized_phone is null or restriction.normalized_phone = resident.verified_phone_e164)
  );

  if p_direction in ('entry', 'exit') and latest.direction = p_direction
    and (p_review_note is null or char_length(p_review_note) < 10) then
    raise exception 'duplicate direction requires a review note';
  end if;
  if p_direction = 'entry' and restriction_match
    and (p_review_note is null or char_length(p_review_note) < 10) then
    raise exception 'restriction match requires a review note';
  end if;
  if p_direction = 'denied' and (p_review_note is null or char_length(p_review_note) < 3) then
    raise exception 'denial reason is required';
  end if;

  event_time := clock_timestamp();
  update private.resident_access_credentials set used_at = event_time,
    used_by_security_membership_id = actor.membership_id where id = credential.id;
  insert into private.resident_access_events(
    organization_id, resident_membership_id, security_membership_id, gate_id,
    credential_id, direction, review_note, possible_restriction_match, occurred_at
  ) values (
    actor.organization_id, resident.id, actor.membership_id, p_gate_id,
    credential.id, p_direction, p_review_note, restriction_match, event_time
  ) returning id into created_id;
  perform private.write_audit_event(actor.organization_id, 'resident_access.' || p_direction,
    'organization_memberships', resident.id, 'authenticated_user', actor.membership_id,
    jsonb_build_object('event_id', created_id, 'gate_id', p_gate_id,
      'possible_restriction_match', restriction_match));
  return query select created_id, p_direction, event_time;
end;
$$;

create function public.correct_resident_access_event(
  p_event_id uuid, p_corrected_direction text, p_reason text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor record; target record; created_id uuid;
begin
  select * into actor from private.current_membership(null);
  if not found or not exists (
    select 1 from public.organization_memberships membership
    where membership.id = actor.membership_id and membership.role in ('admin', 'security')
  ) then raise exception 'resident access correction is not permitted' using errcode = '42501'; end if;
  p_reason := btrim(p_reason);
  if p_corrected_direction not in ('entry', 'exit')
    or char_length(p_reason) not between 10 and 1000 then
    raise exception 'correction details are invalid';
  end if;
  select * into target from private.resident_access_events event
  where event.id = p_event_id and event.organization_id = actor.organization_id
    and event.direction in ('entry', 'exit') and event.corrects_event_id is null
  for update;
  if not found then raise exception 'access event is unavailable'; end if;
  if exists (
    select 1 from private.resident_access_events correction where correction.corrects_event_id = target.id
  ) then raise exception 'access event was already corrected'; end if;
  if target.id <> (
    select event.id from private.resident_access_events event
    where event.organization_id = actor.organization_id
      and event.resident_membership_id = target.resident_membership_id
      and event.direction in ('entry', 'exit')
    order by event.occurred_at desc, event.id desc limit 1
  ) then raise exception 'only the latest resident movement can be corrected'; end if;
  insert into private.resident_access_events(
    organization_id, resident_membership_id, security_membership_id, gate_id,
    direction, review_note, possible_restriction_match, corrects_event_id
  ) values (
    actor.organization_id, target.resident_membership_id, actor.membership_id,
    target.gate_id, p_corrected_direction, p_reason,
    target.possible_restriction_match, target.id
  ) returning id into created_id;
  perform private.write_audit_event(actor.organization_id, 'resident_access.corrected',
    'organization_memberships', target.resident_membership_id,
    'authenticated_user', actor.membership_id,
    jsonb_build_object('original_event_id', target.id, 'correction_event_id', created_id,
      'previous_direction', target.direction, 'corrected_direction', p_corrected_direction,
      'reason', p_reason));
  return created_id;
end;
$$;

create function public.list_resident_access_inventory()
returns table (
  resident_membership_id uuid, resident_name text, member_kind text,
  resident_address text, recorded_entry_at timestamptz, gate_name text
)
language sql stable security definer set search_path = '' as $$
  with actor as (select * from private.current_membership(null)),
  allowed_actor as (
    select actor.* from actor join public.organization_memberships membership
      on membership.id = actor.membership_id
    where membership.role in ('admin', 'security')
  ),
  latest as (
    select distinct on (event.resident_membership_id)
      event.resident_membership_id, event.direction, event.occurred_at, event.gate_id
    from private.resident_access_events event join allowed_actor actor using (organization_id)
    where event.direction in ('entry', 'exit')
    order by event.resident_membership_id, event.occurred_at desc, event.id desc
  )
  select latest.resident_membership_id, coalesce(profile.full_name, 'Resident'),
    household_member.member_kind,
    concat_ws(', ', household.house_number, household.flat_unit, household.area_zone),
    latest.occurred_at, gate.name
  from latest
  join public.organization_memberships membership on membership.id = latest.resident_membership_id
  join public.user_profiles profile on profile.user_id = membership.user_id
  join public.residential_household_members household_member
    on household_member.membership_id = membership.id
  join public.residential_households household on household.id = household_member.household_id
  join public.organization_gates gate on gate.id = latest.gate_id
  where latest.direction = 'entry'
  order by latest.occurred_at desc;
$$;

create function public.list_resident_access_history(p_limit integer default 250)
returns table (
  access_event_id uuid, resident_membership_id uuid, resident_name text, member_kind text, resident_address text,
  direction text, gate_name text, recorded_by_name text, occurred_at timestamptz,
  review_note text, possible_restriction_match boolean, corrects_event_id uuid
)
language sql stable security definer set search_path = '' as $$
  with actor as (select * from private.current_membership(null)),
  allowed_actor as (
    select actor.* from actor join public.organization_memberships membership
      on membership.id = actor.membership_id
    where membership.role in ('admin', 'security')
  )
  select event.id, event.resident_membership_id, coalesce(profile.full_name, 'Resident'), household_member.member_kind,
    concat_ws(', ', household.house_number, household.flat_unit, household.area_zone),
    event.direction, gate.name, coalesce(security_profile.full_name, 'Security'),
    event.occurred_at, event.review_note, event.possible_restriction_match,
    event.corrects_event_id
  from private.resident_access_events event
  join allowed_actor actor using (organization_id)
  join public.organization_memberships membership on membership.id = event.resident_membership_id
  join public.user_profiles profile on profile.user_id = membership.user_id
  join public.residential_household_members household_member on household_member.membership_id = membership.id
  join public.residential_households household on household.id = household_member.household_id
  join public.organization_gates gate on gate.id = event.gate_id
  join public.organization_memberships security on security.id = event.security_membership_id
  left join public.user_profiles security_profile on security_profile.user_id = security.user_id
  order by event.occurred_at desc, event.id desc
  limit least(greatest(coalesce(p_limit, 250), 1), 500);
$$;

create function public.save_my_resident_vehicle(
  p_vehicle_id uuid, p_plate text, p_make text, p_model text,
  p_color text, p_vehicle_type text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor record; household_id uuid; normalized_plate text; display_plate text; saved_id uuid;
begin
  select membership.id, membership.organization_id, household_member.household_id into actor
  from public.organization_memberships membership
  join public.residential_household_members household_member
    on household_member.membership_id = membership.id and household_member.status = 'active'
  join public.residential_households household
    on household.id = household_member.household_id and household.status = 'active'
  where membership.user_id = (select auth.uid())
    and membership.role = 'host' and membership.status = 'active';
  if not found then raise exception 'vehicle registration is not permitted' using errcode = '42501'; end if;
  household_id := actor.household_id;
  display_plate := upper(regexp_replace(btrim(p_plate), '[[:space:]]+', ' ', 'g'));
  normalized_plate := regexp_replace(display_plate, '[^A-Z0-9]', '', 'g');
  p_make := btrim(p_make); p_model := btrim(p_model); p_color := btrim(p_color);
  if normalized_plate !~ '^[A-Z0-9]{3,18}$'
    or char_length(display_plate) > 24
    or char_length(p_make) not between 2 and 60
    or char_length(p_model) not between 1 and 60
    or char_length(p_color) not between 2 and 40
    or p_vehicle_type not in ('car', 'suv', 'van', 'bus', 'motorcycle', 'tricycle', 'truck', 'other') then
    raise exception 'vehicle details are invalid';
  end if;
  if p_vehicle_id is null then
    insert into public.resident_vehicles(
      organization_id, household_id, registered_by_membership_id,
      plate_display, plate_normalized, make, model, color, vehicle_type
    ) values (
      actor.organization_id, household_id, actor.id,
      display_plate, normalized_plate, p_make, p_model, p_color, p_vehicle_type
    ) returning id into saved_id;
  else
    update public.resident_vehicles set
      plate_display = display_plate, plate_normalized = normalized_plate,
      make = p_make, model = p_model, color = p_color, vehicle_type = p_vehicle_type,
      status = 'pending', verified_by_security_membership_id = null,
      verified_at = null, review_note = null, updated_at = clock_timestamp()
    where id = p_vehicle_id and organization_id = actor.organization_id
      and registered_by_membership_id = actor.id
    returning id into saved_id;
    if saved_id is null then raise exception 'vehicle is unavailable'; end if;
  end if;
  perform private.write_audit_event(actor.organization_id, 'resident_vehicle.saved',
    'resident_vehicles', saved_id, 'authenticated_user', actor.id,
    jsonb_build_object('status', 'pending'));
  return saved_id;
end;
$$;

create function public.list_my_resident_vehicles()
returns table (
  vehicle_id uuid, plate_display text, make text, model text, color text,
  vehicle_type text, vehicle_status text, review_note text, updated_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select vehicle.id, vehicle.plate_display, vehicle.make, vehicle.model, vehicle.color,
    vehicle.vehicle_type, vehicle.status, vehicle.review_note, vehicle.updated_at
  from public.resident_vehicles vehicle
  join public.organization_memberships membership
    on membership.id = vehicle.registered_by_membership_id
   and membership.organization_id = vehicle.organization_id
  where membership.user_id = (select auth.uid())
    and membership.role = 'host' and membership.status = 'active'
  order by vehicle.updated_at desc;
$$;

create function public.change_my_resident_vehicle_status(p_vehicle_id uuid, p_status text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record; previous_status text;
begin
  select * into actor from private.current_membership('host');
  if not found then raise exception 'vehicle management is not permitted' using errcode = '42501'; end if;
  if p_status not in ('inactive', 'sold', 'stolen') then raise exception 'vehicle status is invalid'; end if;
  select status into previous_status from public.resident_vehicles
  where id = p_vehicle_id and organization_id = actor.organization_id
    and registered_by_membership_id = actor.membership_id for update;
  if not found then raise exception 'vehicle is unavailable'; end if;
  update public.resident_vehicles set status = p_status,
    verified_by_security_membership_id = null, verified_at = null,
    updated_at = clock_timestamp() where id = p_vehicle_id;
  perform private.write_audit_event(actor.organization_id, 'resident_vehicle.status_changed',
    'resident_vehicles', p_vehicle_id, 'authenticated_user', actor.membership_id,
    jsonb_build_object('previous_status', previous_status, 'status', p_status));
  return true;
end;
$$;

create function public.list_resident_vehicle_inventory(p_status text default null)
returns table (
  vehicle_id uuid, resident_name text, resident_address text, plate_display text,
  make text, model text, color text, vehicle_type text, vehicle_status text,
  verified_by_name text, verified_at timestamptz, review_note text, updated_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  with actor as (select * from private.current_membership(null)),
  allowed_actor as (
    select actor.* from actor join public.organization_memberships membership
      on membership.id = actor.membership_id
    where membership.role in ('admin', 'security')
  )
  select vehicle.id, coalesce(profile.full_name, 'Resident'),
    concat_ws(', ', household.house_number, household.flat_unit, household.area_zone),
    vehicle.plate_display, vehicle.make, vehicle.model, vehicle.color,
    vehicle.vehicle_type, vehicle.status, verifier_profile.full_name,
    vehicle.verified_at, vehicle.review_note, vehicle.updated_at
  from public.resident_vehicles vehicle
  join allowed_actor actor using (organization_id)
  join public.organization_memberships resident on resident.id = vehicle.registered_by_membership_id
  join public.user_profiles profile on profile.user_id = resident.user_id
  join public.residential_households household on household.id = vehicle.household_id
  left join public.organization_memberships verifier on verifier.id = vehicle.verified_by_security_membership_id
  left join public.user_profiles verifier_profile on verifier_profile.user_id = verifier.user_id
  where p_status is null or vehicle.status = p_status
  order by case when vehicle.status = 'pending' then 0 else 1 end, vehicle.updated_at desc
  limit 500;
$$;

create function public.review_resident_vehicle(
  p_vehicle_id uuid, p_decision text, p_review_note text default null
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record; previous_status text;
begin
  select * into actor from private.current_membership('security');
  if not found then raise exception 'vehicle verification is not permitted' using errcode = '42501'; end if;
  if p_decision not in ('verified', 'rejected') then raise exception 'vehicle decision is invalid'; end if;
  p_review_note := nullif(btrim(p_review_note), '');
  if p_decision = 'rejected' and (p_review_note is null or char_length(p_review_note) < 3) then
    raise exception 'rejection reason is required';
  end if;
  select status into previous_status from public.resident_vehicles
  where id = p_vehicle_id and organization_id = actor.organization_id for update;
  if not found or previous_status <> 'pending' then raise exception 'vehicle is not awaiting verification'; end if;
  update public.resident_vehicles set status = p_decision,
    verified_by_security_membership_id = case when p_decision = 'verified' then actor.membership_id else null end,
    verified_at = case when p_decision = 'verified' then clock_timestamp() else null end,
    review_note = p_review_note, updated_at = clock_timestamp()
  where id = p_vehicle_id;
  perform private.write_audit_event(actor.organization_id, 'resident_vehicle.' || p_decision,
    'resident_vehicles', p_vehicle_id, 'authenticated_user', actor.membership_id,
    jsonb_build_object('previous_status', previous_status));
  return true;
end;
$$;

-- Visitor arrival mode is intentionally minimal. Movmak records whether the
-- visitor arrived on foot or in a vehicle, but does not collect a visitor's
-- plate number. The record is immutable and created in the same transaction
-- as admission.
create table private.visit_arrival_records (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  visit_id uuid not null,
  security_membership_id uuid not null,
  arrival_mode text not null check (arrival_mode in ('on_foot', 'vehicle')),
  recorded_at timestamptz not null default clock_timestamp(),
  constraint visit_arrival_records_visit_unique unique (visit_id),
  constraint visit_arrival_records_visit_fk
    foreign key (visit_id, organization_id)
    references public.visits(id, organization_id) on delete restrict,
  constraint visit_arrival_records_security_fk
    foreign key (security_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict
);

alter table private.visit_arrival_records enable row level security;
alter table private.visit_arrival_records force row level security;
revoke all on private.visit_arrival_records from public, anon, authenticated, service_role;

create trigger visit_arrival_records_append_only
before update or delete on private.visit_arrival_records
for each row execute function private.prevent_immutable_log_mutation();

create function public.decide_visit_by_qr_v2(
  p_qr_token_hash bytea, p_decision text,
  p_admitted_companion_count smallint default null,
  p_reason_category text default null,
  p_confidential_note text default null,
  p_arrival_mode text default null
)
returns table (decided_visit_id uuid, decided_visit_reference text, resulting_status public.visit_status)
language plpgsql security definer set search_path = '' as $$
declare target record; actor record; result record;
begin
  if p_decision = 'allowed' and (p_arrival_mode is null or p_arrival_mode not in ('on_foot', 'vehicle')) then
    raise exception 'visitor arrival mode is required';
  end if;
  if p_decision <> 'allowed' and p_arrival_mode is not null then
    raise exception 'visitor arrival mode is only recorded on admission';
  end if;

  select visit.id, visit.organization_id into target
  from public.visit_qr_credentials credential
  join public.visits visit
    on visit.id = credential.visit_id and visit.organization_id = credential.organization_id
  where credential.token_hash = p_qr_token_hash;

  select * into result from public.decide_visit_by_qr(
    p_qr_token_hash, p_decision, p_admitted_companion_count,
    p_reason_category, p_confidential_note
  );

  if p_decision = 'allowed' then
    select membership.id into actor
    from public.organization_memberships membership
    where membership.user_id = (select auth.uid())
      and membership.organization_id = target.organization_id
      and membership.role = 'security'
      and membership.status = 'active';
    if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;

    insert into private.visit_arrival_records(
      organization_id, visit_id, security_membership_id, arrival_mode
    ) values (
      target.organization_id, target.id, actor.id, p_arrival_mode
    );
    perform private.write_audit_event(
      target.organization_id, 'visit.arrival_mode_recorded',
      'visits', target.id, 'authenticated_user', actor.id,
      jsonb_build_object('arrival_mode', p_arrival_mode)
    );
  end if;

  return query select result.decided_visit_id, result.decided_visit_reference, result.resulting_status;
end;
$$;

create function public.register_gate_visit_idempotent_v2(
  p_host_membership_id uuid, p_full_name text, p_phone text,
  p_phone_not_provided boolean, p_purpose text, p_group_size smallint,
  p_host_code_attempt_id bigint, p_idempotency_key_hash bytea,
  p_input_fingerprint bytea, p_arrival_mode text
)
returns table (registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare result record; target record; existing_mode text;
begin
  if p_arrival_mode is null or p_arrival_mode not in ('on_foot', 'vehicle') then
    raise exception 'visitor arrival mode is required';
  end if;

  select * into result from public.register_gate_visit_idempotent(
    p_host_membership_id, p_full_name, p_phone, p_phone_not_provided,
    p_purpose, p_group_size, p_host_code_attempt_id,
    p_idempotency_key_hash, p_input_fingerprint
  );

  select visit.organization_id, visit.checked_in_by_membership_id into target
  from public.visits visit where visit.id = result.registered_visit_id;
  if target.checked_in_by_membership_id is null then
    raise exception 'gate registration did not record Security attribution';
  end if;

  insert into private.visit_arrival_records(
    organization_id, visit_id, security_membership_id, arrival_mode
  ) values (
    target.organization_id, result.registered_visit_id,
    target.checked_in_by_membership_id, p_arrival_mode
  ) on conflict (visit_id) do nothing;

  select arrival.arrival_mode into existing_mode
  from private.visit_arrival_records arrival
  where arrival.visit_id = result.registered_visit_id;
  if existing_mode is distinct from p_arrival_mode then
    raise exception 'idempotent visitor registration has a different arrival mode';
  end if;

  if not result.replayed then
    perform private.write_audit_event(
      target.organization_id, 'visit.arrival_mode_recorded',
      'visits', result.registered_visit_id, 'authenticated_user',
      target.checked_in_by_membership_id,
      jsonb_build_object('arrival_mode', p_arrival_mode)
    );
  end if;

  return query select result.registered_visit_id, result.registered_visit_reference, result.replayed;
end;
$$;

revoke all on function private.current_membership(public.organization_role) from public, anon, authenticated, service_role;
revoke all on function private.preview_resident_access_credential(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function private.create_default_organization_gate() from public, anon, authenticated, service_role;

revoke all on function public.issue_resident_access_credential(bytea, bytea) from public, anon, authenticated, service_role;
revoke all on function public.check_my_resident_access_credential(bytea, bytea) from public, anon, authenticated, service_role;
revoke all on function public.preview_resident_access_by_qr(bytea) from public, anon, authenticated, service_role;
revoke all on function public.preview_resident_access_by_code(bytea) from public, anon, authenticated, service_role;
revoke all on function public.list_organization_gates() from public, anon, authenticated, service_role;
revoke all on function public.manage_organization_gate(uuid, text, boolean) from public, anon, authenticated, service_role;
revoke all on function public.record_resident_access(uuid, text, uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.correct_resident_access_event(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.list_resident_access_inventory() from public, anon, authenticated, service_role;
revoke all on function public.list_resident_access_history(integer) from public, anon, authenticated, service_role;
revoke all on function public.save_my_resident_vehicle(uuid, text, text, text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.list_my_resident_vehicles() from public, anon, authenticated, service_role;
revoke all on function public.change_my_resident_vehicle_status(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.list_resident_vehicle_inventory(text) from public, anon, authenticated, service_role;
revoke all on function public.review_resident_vehicle(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.decide_visit_by_qr_v2(bytea, text, smallint, text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.register_gate_visit_idempotent_v2(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text) from public, anon, authenticated, service_role;

grant execute on function public.issue_resident_access_credential(bytea, bytea) to authenticated;
grant execute on function public.check_my_resident_access_credential(bytea, bytea) to authenticated;
grant execute on function public.preview_resident_access_by_qr(bytea) to authenticated;
grant execute on function public.preview_resident_access_by_code(bytea) to authenticated;
grant execute on function public.list_organization_gates() to authenticated;
grant execute on function public.manage_organization_gate(uuid, text, boolean) to authenticated;
grant execute on function public.record_resident_access(uuid, text, uuid, text) to authenticated;
grant execute on function public.correct_resident_access_event(uuid, text, text) to authenticated;
grant execute on function public.list_resident_access_inventory() to authenticated;
grant execute on function public.list_resident_access_history(integer) to authenticated;
grant execute on function public.save_my_resident_vehicle(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.list_my_resident_vehicles() to authenticated;
grant execute on function public.change_my_resident_vehicle_status(uuid, text) to authenticated;
grant execute on function public.list_resident_vehicle_inventory(text) to authenticated;
grant execute on function public.review_resident_vehicle(uuid, text, text) to authenticated;
grant execute on function public.decide_visit_by_qr_v2(bytea, text, smallint, text, text, text) to authenticated;
grant execute on function public.register_gate_visit_idempotent_v2(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text) to authenticated;
