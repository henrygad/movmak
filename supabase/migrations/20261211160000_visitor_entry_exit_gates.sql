begin;

alter table public.visits
  add column check_in_gate_id uuid,
  add column check_out_gate_id uuid;

alter table public.visits
  add constraint visits_check_in_gate_fk
    foreign key (check_in_gate_id, organization_id)
    references public.organization_gates(id, organization_id) on delete restrict,
  add constraint visits_check_out_gate_fk
    foreign key (check_out_gate_id, organization_id)
    references public.organization_gates(id, organization_id) on delete restrict;

create index visits_check_in_gate_idx on public.visits(organization_id, check_in_gate_id)
  where check_in_gate_id is not null;
create index visits_check_out_gate_idx on public.visits(organization_id, check_out_gate_id)
  where check_out_gate_id is not null;

create function public.decide_visit_by_qr_v3(
  p_qr_token_hash bytea, p_decision text,
  p_admitted_companion_count smallint default null,
  p_reason_category text default null,
  p_confidential_note text default null,
  p_arrival_mode text default null,
  p_gate_id uuid default null
)
returns table (decided_visit_id uuid, decided_visit_reference text, resulting_status public.visit_status)
language plpgsql security definer set search_path = '' as $$
declare actor record; result record;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'security' and membership.status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_gate_id is null or not exists (
    select 1 from public.organization_gates gate
    where gate.id = p_gate_id and gate.organization_id = actor.organization_id and gate.is_active
  ) then raise exception 'select an active organization gate'; end if;

  select * into result from public.decide_visit_by_qr_v2(
    p_qr_token_hash, p_decision, p_admitted_companion_count,
    p_reason_category, p_confidential_note, p_arrival_mode
  );
  if p_decision = 'allowed' then
    update public.visits set check_in_gate_id = p_gate_id
    where id = result.decided_visit_id and organization_id = actor.organization_id;
    perform private.write_audit_event(
      actor.organization_id, 'visit.entry_gate_recorded', 'visits', result.decided_visit_id,
      'authenticated_user', actor.id, jsonb_build_object('gate_id', p_gate_id)
    );
  end if;
  return query select result.decided_visit_id, result.decided_visit_reference, result.resulting_status;
end;
$$;

create function public.check_out_visit_v3(p_visit_id uuid, p_gate_id uuid)
returns table (checked_out_visit_id uuid, checked_out_visit_reference text)
language plpgsql security definer set search_path = '' as $$
declare actor record; result record;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'security' and membership.status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_gate_id is null or not exists (
    select 1 from public.organization_gates gate
    where gate.id = p_gate_id and gate.organization_id = actor.organization_id and gate.is_active
  ) then raise exception 'select an active organization gate'; end if;

  select * into result from public.check_out_visit_v2(p_visit_id);
  update public.visits set check_out_gate_id = p_gate_id
  where id = result.checked_out_visit_id and organization_id = actor.organization_id;
  perform private.write_audit_event(
    actor.organization_id, 'visit.exit_gate_recorded', 'visits', result.checked_out_visit_id,
    'authenticated_user', actor.id, jsonb_build_object('gate_id', p_gate_id)
  );
  return query select result.checked_out_visit_id, result.checked_out_visit_reference;
end;
$$;

create function public.register_gate_visit_idempotent_v3(
  p_host_membership_id uuid, p_full_name text, p_phone text,
  p_phone_not_provided boolean, p_purpose text, p_group_size smallint,
  p_host_code_attempt_id bigint, p_idempotency_key_hash bytea,
  p_input_fingerprint bytea, p_arrival_mode text, p_gate_id uuid
)
returns table (registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare actor record; result record; existing_gate uuid;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'security' and membership.status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_gate_id is null or not exists (
    select 1 from public.organization_gates gate
    where gate.id = p_gate_id and gate.organization_id = actor.organization_id and gate.is_active
  ) then raise exception 'select an active organization gate'; end if;

  select * into result from public.register_gate_visit_idempotent_v2(
    p_host_membership_id, p_full_name, p_phone, p_phone_not_provided,
    p_purpose, p_group_size, p_host_code_attempt_id, p_idempotency_key_hash,
    p_input_fingerprint, p_arrival_mode
  );
  select check_in_gate_id into existing_gate from public.visits
  where id = result.registered_visit_id and organization_id = actor.organization_id for update;
  if existing_gate is not null and existing_gate <> p_gate_id then
    raise exception 'idempotent visitor registration has a different entry gate';
  end if;
  update public.visits set check_in_gate_id = p_gate_id where id = result.registered_visit_id;
  if not result.replayed then
    perform private.write_audit_event(
      actor.organization_id, 'visit.entry_gate_recorded', 'visits', result.registered_visit_id,
      'authenticated_user', actor.id, jsonb_build_object('gate_id', p_gate_id)
    );
  end if;
  return query select result.registered_visit_id, result.registered_visit_reference, result.replayed;
end;
$$;

create function public.get_currently_inside_v2()
returns table (
  visit_id uuid, visit_reference text, visitor_name text, host_name text,
  host_phone text, host_address text, purpose text, group_size smallint,
  checked_in_at timestamptz, authorization_source text,
  authorized_companion_count smallint, declared_companion_count smallint,
  admitted_companion_count smallint, check_in_gate_name text
)
language sql stable security definer set search_path = '' as $$
  select visit.id, visit.visit_reference, visitor.full_name,
    coalesce(profile.full_name, 'Organization host'), profile.phone, profile.address,
    visit.purpose, visit.group_size, visit.checked_in_at, visit.authorization_source,
    visit.authorized_companion_count, visit.declared_companion_count,
    visit.admitted_companion_count, gate.name
  from public.organization_memberships actor
  join public.visits visit on visit.organization_id = actor.organization_id and visit.status = 'inside'
  join public.visitors visitor on visitor.id = visit.visitor_id and visitor.organization_id = visit.organization_id
  join public.organization_memberships host on host.id = visit.host_membership_id and host.organization_id = visit.organization_id
  left join public.user_profiles profile on profile.user_id = host.user_id
  left join public.organization_gates gate on gate.id = visit.check_in_gate_id and gate.organization_id = visit.organization_id
  where actor.user_id = (select auth.uid()) and actor.status = 'active' and actor.role = 'security'
  order by visit.checked_in_at desc;
$$;

create function public.get_authorized_visit_detail_v2(p_visit_id uuid)
returns table (
  visit_id uuid, visit_reference text, visitor_name text, visitor_phone text,
  host_name text, host_phone text, host_address text, host_occupancy_type text,
  purpose text, group_size smallint, entry_method public.visit_entry_method,
  visit_status public.visit_status, registered_at timestamptz, checked_in_at timestamptz,
  checked_out_at timestamptz, checked_in_by_name text, checked_out_by_name text,
  check_in_gate_name text, check_out_gate_name text
)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select membership.organization_id, membership.role, auth_user.created_at as account_created_at
    from public.organization_memberships membership
    join auth.users auth_user on auth_user.id = membership.user_id
    where membership.user_id = (select auth.uid()) and membership.status = 'active'
      and membership.role in ('admin', 'security')
  )
  select visit.id, visit.visit_reference, visitor.full_name, visitor.phone,
    coalesce(host_profile.full_name, 'Organization host'), host_profile.phone,
    host_profile.address, host_profile.occupancy_type, visit.purpose, visit.group_size,
    visit.entry_method, visit.status, visit.registered_at, visit.checked_in_at,
    visit.checked_out_at, checkin_profile.full_name, checkout_profile.full_name,
    entry_gate.name, exit_gate.name
  from actor
  join public.visits visit on visit.organization_id = actor.organization_id
    and (actor.role = 'admin' or visit.registered_at >= actor.account_created_at)
  join public.visitors visitor on visitor.id = visit.visitor_id and visitor.organization_id = visit.organization_id
  join public.organization_memberships host on host.id = visit.host_membership_id and host.organization_id = visit.organization_id
  left join public.user_profiles host_profile on host_profile.user_id = host.user_id
  left join public.organization_memberships checkin_actor on checkin_actor.id = visit.checked_in_by_membership_id and checkin_actor.organization_id = visit.organization_id
  left join public.user_profiles checkin_profile on checkin_profile.user_id = checkin_actor.user_id
  left join public.organization_memberships checkout_actor on checkout_actor.id = visit.checked_out_by_membership_id and checkout_actor.organization_id = visit.organization_id
  left join public.user_profiles checkout_profile on checkout_profile.user_id = checkout_actor.user_id
  left join public.organization_gates entry_gate on entry_gate.id = visit.check_in_gate_id and entry_gate.organization_id = visit.organization_id
  left join public.organization_gates exit_gate on exit_gate.id = visit.check_out_gate_id and exit_gate.organization_id = visit.organization_id
  where visit.id = p_visit_id;
$$;

revoke all on function public.decide_visit_by_qr_v3(bytea, text, smallint, text, text, text, uuid) from public, anon, authenticated, service_role;
revoke all on function public.check_out_visit_v3(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.register_gate_visit_idempotent_v3(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text, uuid) from public, anon, authenticated, service_role;
revoke all on function public.get_currently_inside_v2() from public, anon, authenticated, service_role;
revoke all on function public.get_authorized_visit_detail_v2(uuid) from public, anon, authenticated, service_role;

grant execute on function public.decide_visit_by_qr_v3(bytea, text, smallint, text, text, text, uuid) to authenticated;
grant execute on function public.check_out_visit_v3(uuid, uuid) to authenticated;
grant execute on function public.register_gate_visit_idempotent_v3(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text, uuid) to authenticated;
grant execute on function public.get_currently_inside_v2() to authenticated;
grant execute on function public.get_authorized_visit_detail_v2(uuid) to authenticated;

comment on column public.visits.check_in_gate_id is 'Organization gate where Security admitted the visitor.';
comment on column public.visits.check_out_gate_id is 'Organization gate where Security recorded the visitor departure.';

commit;
