begin;

create table public.organization_policies (
  organization_id uuid primary key references public.organizations(id) on delete restrict,
  emergency_contact_name text,
  emergency_contact_phone text,
  gate_instructions text,
  max_visitor_companions smallint not null default 9,
  allowed_visitor_purposes text[] not null default array['Social visit','Business meeting','Delivery','Maintenance or repairs','Domestic work','Event','Overnight stay','Other'],
  visitor_data_retention_days integer not null default 365,
  updated_by_membership_id uuid,
  updated_at timestamptz not null default clock_timestamp(),
  constraint organization_policies_updater_fk foreign key (updated_by_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint organization_policies_emergency_name_check check (emergency_contact_name is null or char_length(btrim(emergency_contact_name)) between 2 and 120),
  constraint organization_policies_emergency_phone_check check (emergency_contact_phone is null or emergency_contact_phone ~ '^\+[1-9][0-9]{7,14}$'),
  constraint organization_policies_gate_instructions_check check (gate_instructions is null or char_length(btrim(gate_instructions)) between 3 and 1000),
  constraint organization_policies_companions_check check (max_visitor_companions between 0 and 99),
  constraint organization_policies_retention_check check (visitor_data_retention_days between 30 and 2555),
  constraint organization_policies_purposes_check check (
    cardinality(allowed_visitor_purposes) between 1 and 8
    and allowed_visitor_purposes <@ array['Social visit','Business meeting','Delivery','Maintenance or repairs','Domestic work','Event','Overnight stay','Other']::text[]
  )
);

insert into public.organization_policies(organization_id)
select id from public.organizations on conflict do nothing;

create function private.create_default_organization_policies()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.organization_policies(organization_id) values(new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger organizations_create_default_policies
after insert on public.organizations
for each row execute function private.create_default_organization_policies();

alter table public.organization_policies enable row level security;
alter table public.organization_policies force row level security;
revoke all on public.organization_policies from public, anon, authenticated, service_role;

create function public.get_organization_policies()
returns table (
  organization_timezone text, emergency_contact_name text, emergency_contact_phone text,
  gate_instructions text, max_visitor_companions smallint,
  allowed_visitor_purposes text[], visitor_data_retention_days integer, updated_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select organization.timezone, policy.emergency_contact_name, policy.emergency_contact_phone,
    policy.gate_instructions, policy.max_visitor_companions,
    policy.allowed_visitor_purposes, policy.visitor_data_retention_days, policy.updated_at
  from public.organization_memberships actor
  join public.organizations organization on organization.id = actor.organization_id
  join public.organization_policies policy on policy.organization_id = actor.organization_id
  where actor.user_id = (select auth.uid()) and actor.status = 'active';
$$;

create function public.update_organization_policies(
  p_timezone text, p_emergency_contact_name text, p_emergency_contact_phone text,
  p_gate_instructions text, p_max_visitor_companions smallint,
  p_allowed_visitor_purposes text[], p_visitor_data_retention_days integer
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'organization policy update is not permitted' using errcode = '42501'; end if;
  p_emergency_contact_name := nullif(btrim(p_emergency_contact_name), '');
  p_emergency_contact_phone := nullif(btrim(p_emergency_contact_phone), '');
  p_gate_instructions := nullif(btrim(p_gate_instructions), '');
  if not exists(select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then raise exception 'organization timezone is invalid'; end if;
  if p_emergency_contact_name is not null and char_length(p_emergency_contact_name) not between 2 and 120 then raise exception 'emergency contact name is invalid'; end if;
  if p_emergency_contact_phone is not null and p_emergency_contact_phone !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'emergency contact phone is invalid'; end if;
  if p_gate_instructions is not null and char_length(p_gate_instructions) not between 3 and 1000 then raise exception 'gate instructions are invalid'; end if;
  if p_max_visitor_companions not between 0 and 99 then raise exception 'visitor companion policy is invalid'; end if;
  if p_visitor_data_retention_days not between 30 and 2555 then raise exception 'visitor retention policy is invalid'; end if;
  if cardinality(p_allowed_visitor_purposes) not between 1 and 8 or not p_allowed_visitor_purposes <@ array['Social visit','Business meeting','Delivery','Maintenance or repairs','Domestic work','Event','Overnight stay','Other']::text[] then raise exception 'visitor purpose policy is invalid'; end if;
  update public.organization_policies set
    emergency_contact_name = p_emergency_contact_name, emergency_contact_phone = p_emergency_contact_phone,
    gate_instructions = p_gate_instructions, max_visitor_companions = p_max_visitor_companions,
    allowed_visitor_purposes = p_allowed_visitor_purposes,
    visitor_data_retention_days = p_visitor_data_retention_days,
    updated_by_membership_id = actor.id, updated_at = clock_timestamp()
  where organization_id = actor.organization_id;
  update public.organizations set timezone = p_timezone where id = actor.organization_id;
  perform private.write_audit_event(actor.organization_id, 'organization.policies_updated', 'organization_policies', actor.organization_id, 'authenticated_user', actor.id,
    jsonb_build_object('max_visitor_companions', p_max_visitor_companions, 'visitor_data_retention_days', p_visitor_data_retention_days));
  return true;
end;
$$;

create function private.enforce_invitation_policy()
returns trigger language plpgsql security definer set search_path = '' as $$
declare policy record;
begin
  select * into policy from public.organization_policies where organization_id = new.organization_id;
  if not found then return new; end if;
  if new.purpose is not null and not (new.purpose = any(policy.allowed_visitor_purposes)) then raise exception 'visit purpose is not allowed by organization policy'; end if;
  if new.max_companion_count is not null and new.max_companion_count > policy.max_visitor_companions then raise exception 'companion count exceeds organization policy'; end if;
  return new;
end;
$$;

create trigger invitation_credentials_enforce_policy
before insert or update of purpose, max_companion_count on public.invitation_credentials
for each row execute function private.enforce_invitation_policy();

create function private.enforce_visit_policy()
returns trigger language plpgsql security definer set search_path = '' as $$
declare policy record; companion_count integer;
begin
  select * into policy from public.organization_policies where organization_id = new.organization_id;
  if not found then return new; end if;
  if not (new.purpose = any(policy.allowed_visitor_purposes)) then raise exception 'visit purpose is not allowed by organization policy'; end if;
  companion_count := coalesce(new.authorized_companion_count, greatest(new.group_size - 1, 0));
  if new.authorization_source <> 'security_gate' and companion_count > policy.max_visitor_companions then raise exception 'companion count exceeds organization policy'; end if;
  return new;
end;
$$;

create trigger visits_enforce_organization_policy
before insert or update of purpose, authorized_companion_count, group_size on public.visits
for each row execute function private.enforce_visit_policy();

create table public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  notification_type text not null,
  title text not null,
  message text not null,
  action_path text not null,
  severity text not null default 'info',
  event_key text not null,
  created_at timestamptz not null default clock_timestamp(),
  constraint admin_notifications_id_org_unique unique(id, organization_id),
  constraint admin_notifications_event_unique unique(organization_id, event_key),
  constraint admin_notifications_type_check check (notification_type in ('membership','vehicle','security_report','gate','system')),
  constraint admin_notifications_severity_check check (severity in ('info','warning','critical')),
  constraint admin_notifications_copy_check check (char_length(title) between 2 and 120 and char_length(message) between 2 and 500),
  constraint admin_notifications_path_check check (action_path ~ '^/app/admin(?:/|$)')
);
create index admin_notifications_org_created_idx on public.admin_notifications(organization_id, created_at desc);

create table private.admin_notification_states (
  notification_id uuid not null,
  organization_id uuid not null,
  admin_membership_id uuid not null,
  read_at timestamptz,
  archived_at timestamptz,
  primary key(notification_id, admin_membership_id),
  foreign key(notification_id, organization_id) references public.admin_notifications(id, organization_id) on delete restrict,
  foreign key(admin_membership_id, organization_id) references public.organization_memberships(id, organization_id) on delete restrict
);

alter table public.admin_notifications enable row level security;
alter table public.admin_notifications force row level security;
alter table private.admin_notification_states enable row level security;
alter table private.admin_notification_states force row level security;
revoke all on public.admin_notifications from public, anon, authenticated, service_role;
revoke all on private.admin_notification_states from public, anon, authenticated, service_role;

create function private.create_admin_notification(
  p_organization_id uuid, p_type text, p_title text, p_message text,
  p_action_path text, p_severity text, p_event_key text
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.admin_notifications(organization_id, notification_type, title, message, action_path, severity, event_key)
  values(p_organization_id, p_type, p_title, p_message, p_action_path, p_severity, p_event_key)
  on conflict(organization_id, event_key) do nothing;
end;
$$;

create function private.notify_admin_membership_request()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'pending' then perform private.create_admin_notification(new.organization_id, 'membership', 'Member approval required', 'A new organization member is waiting for review.', '/app/admin/invitations', 'warning', 'membership:' || new.id::text); end if;
  return new;
end;
$$;
create trigger membership_requests_notify_admin after insert on private.organization_membership_requests
for each row execute function private.notify_admin_membership_request();

create function private.notify_admin_security_report()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.create_admin_notification(new.organization_id, 'security_report', 'New security report', 'A resident submitted a security report for administrator review.', '/app/admin/security-reports', 'warning', 'security-report:' || new.id::text);
  return new;
end;
$$;
create trigger security_reports_notify_admin after insert on public.resident_security_reports
for each row execute function private.notify_admin_security_report();

create function private.notify_admin_vehicle_review()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    perform private.create_admin_notification(new.organization_id, 'vehicle', 'Vehicle verification required', 'A resident vehicle is waiting for physical verification.', '/app/admin/vehicles', 'info', 'vehicle:' || new.id::text || ':' || extract(epoch from new.updated_at)::bigint::text);
  end if;
  return new;
end;
$$;
create trigger resident_vehicles_notify_admin after insert or update of status on public.resident_vehicles
for each row execute function private.notify_admin_vehicle_review();

create function private.notify_admin_gate_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.is_active and not new.is_active then
    perform private.create_admin_notification(new.organization_id, 'gate', 'Gate deactivated', new.name || ' was deactivated.', '/app/admin/resident-access', 'warning', 'gate-disabled:' || new.id::text || ':' || extract(epoch from new.updated_at)::bigint::text);
  end if;
  return new;
end;
$$;
create trigger organization_gates_notify_admin after update of is_active on public.organization_gates
for each row execute function private.notify_admin_gate_change();

insert into public.admin_notifications(organization_id, notification_type, title, message, action_path, severity, event_key)
select organization_id, 'membership', 'Member approval required', 'An organization member is waiting for review.', '/app/admin/invitations', 'warning', 'membership:' || id::text
from private.organization_membership_requests where status = 'pending' on conflict do nothing;
insert into public.admin_notifications(organization_id, notification_type, title, message, action_path, severity, event_key)
select organization_id, 'vehicle', 'Vehicle verification required', 'A resident vehicle is waiting for physical verification.', '/app/admin/vehicles', 'info', 'vehicle:' || id::text || ':initial'
from public.resident_vehicles where status = 'pending' on conflict do nothing;
insert into public.admin_notifications(organization_id, notification_type, title, message, action_path, severity, event_key)
select organization_id, 'security_report', 'Open security report', 'A resident security report requires administrator review.', '/app/admin/security-reports', 'warning', 'security-report:' || id::text
from public.resident_security_reports where status <> 'resolved' on conflict do nothing;

create function public.list_my_admin_notifications(p_filter text default 'all')
returns table(notification_id uuid, notification_type text, title text, message text, action_path text, severity text, created_at timestamptz, read_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select id, organization_id from public.organization_memberships
    where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  )
  select notification.id, notification.notification_type, notification.title, notification.message,
    notification.action_path, notification.severity, notification.created_at, state.read_at
  from actor join public.admin_notifications notification using(organization_id)
  left join private.admin_notification_states state on state.notification_id = notification.id
    and state.organization_id = notification.organization_id and state.admin_membership_id = actor.id
  where state.archived_at is null and (p_filter <> 'unread' or state.read_at is null)
    and (p_filter in ('all','unread') or notification.notification_type = p_filter)
  order by (state.read_at is null) desc, notification.created_at desc limit 200;
$$;

create function public.get_my_admin_notification_count()
returns integer language sql stable security definer set search_path = '' as $$
  with actor as (
    select id, organization_id from public.organization_memberships
    where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  )
  select count(*)::integer from actor join public.admin_notifications notification using(organization_id)
  left join private.admin_notification_states state on state.notification_id = notification.id
    and state.organization_id = notification.organization_id and state.admin_membership_id = actor.id
  where state.read_at is null and state.archived_at is null;
$$;

create function public.manage_my_admin_notification(p_notification_id uuid, p_action text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record;
begin
  if p_action not in ('read','archive') then raise exception 'notification action is invalid'; end if;
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'notification action is not permitted' using errcode = '42501'; end if;
  if not exists(select 1 from public.admin_notifications where id = p_notification_id and organization_id = actor.organization_id) then raise exception 'notification is unavailable'; end if;
  insert into private.admin_notification_states(notification_id, organization_id, admin_membership_id, read_at, archived_at)
  values(p_notification_id, actor.organization_id, actor.id, clock_timestamp(), case when p_action = 'archive' then clock_timestamp() end)
  on conflict(notification_id, admin_membership_id) do update set
    read_at = coalesce(private.admin_notification_states.read_at, excluded.read_at),
    archived_at = case when p_action = 'archive' then excluded.archived_at else private.admin_notification_states.archived_at end;
  return true;
end;
$$;

create function public.mark_all_my_admin_notifications_read()
returns integer language plpgsql security definer set search_path = '' as $$
declare actor record; affected integer;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'notification action is not permitted' using errcode = '42501'; end if;
  insert into private.admin_notification_states(notification_id, organization_id, admin_membership_id, read_at)
  select id, organization_id, actor.id, clock_timestamp() from public.admin_notifications where organization_id = actor.organization_id
  on conflict(notification_id, admin_membership_id) do update set read_at = coalesce(private.admin_notification_states.read_at, excluded.read_at);
  get diagnostics affected = row_count;
  return affected;
end;
$$;

create trigger admin_notifications_signal_live_change after insert on public.admin_notifications
for each row execute function private.signal_organization_change();
create trigger admin_notification_states_signal_live_change after insert or update on private.admin_notification_states
for each row execute function private.signal_organization_change();

revoke all on function private.create_default_organization_policies() from public, anon, authenticated, service_role;
revoke all on function private.enforce_invitation_policy() from public, anon, authenticated, service_role;
revoke all on function private.enforce_visit_policy() from public, anon, authenticated, service_role;
revoke all on function private.create_admin_notification(uuid,text,text,text,text,text,text) from public, anon, authenticated, service_role;
revoke all on function private.notify_admin_membership_request() from public, anon, authenticated, service_role;
revoke all on function private.notify_admin_security_report() from public, anon, authenticated, service_role;
revoke all on function private.notify_admin_vehicle_review() from public, anon, authenticated, service_role;
revoke all on function private.notify_admin_gate_change() from public, anon, authenticated, service_role;
revoke all on function public.get_organization_policies() from public, anon, authenticated, service_role;
revoke all on function public.update_organization_policies(text,text,text,text,smallint,text[],integer) from public, anon, authenticated, service_role;
revoke all on function public.list_my_admin_notifications(text) from public, anon, authenticated, service_role;
revoke all on function public.get_my_admin_notification_count() from public, anon, authenticated, service_role;
revoke all on function public.manage_my_admin_notification(uuid,text) from public, anon, authenticated, service_role;
revoke all on function public.mark_all_my_admin_notifications_read() from public, anon, authenticated, service_role;
grant execute on function public.get_organization_policies() to authenticated;
grant execute on function public.update_organization_policies(text,text,text,text,smallint,text[],integer) to authenticated;
grant execute on function public.list_my_admin_notifications(text) to authenticated;
grant execute on function public.get_my_admin_notification_count() to authenticated;
grant execute on function public.manage_my_admin_notification(uuid,text) to authenticated;
grant execute on function public.mark_all_my_admin_notifications_read() to authenticated;

comment on column public.organization_policies.visitor_data_retention_days is 'Approved retention target. Automated deletion is intentionally not performed; retention actions require an audited archival workflow.';

commit;
