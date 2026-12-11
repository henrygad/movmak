-- Keep one non-sensitive revision row per organization. Realtime clients watch
-- this row and refresh their server-rendered workspace when business data changes.

create table public.organization_live_state (
  organization_id uuid primary key references public.organizations(id) on delete restrict,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default clock_timestamp()
);

alter table public.organization_live_state enable row level security;
alter table public.organization_live_state force row level security;

revoke all on table public.organization_live_state from public, anon;
grant select on table public.organization_live_state to authenticated;

create policy organization_live_state_select_member
on public.organization_live_state
for select
to authenticated
using (
  exists (
    select 1
    from public.organization_memberships membership
    where membership.organization_id = organization_live_state.organization_id
      and membership.user_id = (select auth.uid())
  )
);

create function private.bump_organization_live_state(p_organization_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.organization_live_state (organization_id, revision, updated_at)
  values (p_organization_id, 1, clock_timestamp())
  on conflict (organization_id) do update
  set revision = public.organization_live_state.revision + 1,
      updated_at = excluded.updated_at;
$$;

revoke all on function private.bump_organization_live_state(uuid)
from public, anon, authenticated, service_role;

create function private.signal_organization_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed_row jsonb;
  changed_organization_id uuid;
begin
  changed_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;

  if tg_table_schema = 'public' and tg_table_name = 'organizations' then
    changed_organization_id := (changed_row ->> 'id')::uuid;
  else
    changed_organization_id := (changed_row ->> 'organization_id')::uuid;
  end if;

  if changed_organization_id is not null then
    perform private.bump_organization_live_state(changed_organization_id);
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create function private.signal_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed_row jsonb;
  changed_user_id uuid;
  affected_organization_id uuid;
begin
  changed_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  changed_user_id := (changed_row ->> 'user_id')::uuid;

  for affected_organization_id in
    select membership.organization_id
    from public.organization_memberships membership
    where membership.user_id = changed_user_id
    union
    select request.organization_id
    from private.organization_membership_requests request
    where request.user_id = changed_user_id
  loop
    perform private.bump_organization_live_state(affected_organization_id);
  end loop;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function private.signal_organization_change()
from public, anon, authenticated, service_role;
revoke all on function private.signal_profile_change()
from public, anon, authenticated, service_role;

create trigger organizations_signal_live_change
after insert or update or delete on public.organizations
for each row execute function private.signal_organization_change();

create trigger user_profiles_signal_live_change
after insert or update or delete on public.user_profiles
for each row execute function private.signal_profile_change();

create trigger organization_memberships_signal_live_change
after insert or update or delete on public.organization_memberships
for each row execute function private.signal_organization_change();

create trigger organization_membership_requests_signal_live_change
after insert or update or delete on private.organization_membership_requests
for each row execute function private.signal_organization_change();

create trigger organization_join_links_signal_live_change
after insert or update or delete on private.organization_join_links
for each row execute function private.signal_organization_change();

create trigger visits_signal_live_change
after insert or update or delete on public.visits
for each row execute function private.signal_organization_change();

create trigger visitors_signal_live_change
after insert or update or delete on public.visitors
for each row execute function private.signal_organization_change();

create trigger audit_events_signal_live_change
after insert on public.audit_events
for each row execute function private.signal_organization_change();

create trigger resident_notifications_signal_live_change
after insert or update or delete on public.resident_notifications
for each row execute function private.signal_organization_change();

create trigger resident_security_reports_signal_live_change
after insert or update or delete on public.resident_security_reports
for each row execute function private.signal_organization_change();

create trigger residential_households_signal_live_change
after insert or update or delete on public.residential_households
for each row execute function private.signal_organization_change();

create trigger residential_household_members_signal_live_change
after insert or update or delete on public.residential_household_members
for each row execute function private.signal_organization_change();

create trigger resident_vehicles_signal_live_change
after insert or update or delete on public.resident_vehicles
for each row execute function private.signal_organization_change();

create trigger organization_gates_signal_live_change
after insert or update or delete on public.organization_gates
for each row execute function private.signal_organization_change();

create trigger family_invitations_signal_live_change
after insert or update or delete on private.family_invitations
for each row execute function private.signal_organization_change();

create trigger access_restrictions_signal_live_change
after insert or update or delete on private.access_restrictions
for each row execute function private.signal_organization_change();

create trigger resident_access_events_signal_live_change
after insert or update or delete on private.resident_access_events
for each row execute function private.signal_organization_change();

create trigger visit_arrival_records_signal_live_change
after insert or update or delete on private.visit_arrival_records
for each row execute function private.signal_organization_change();

create trigger visit_gate_decisions_signal_live_change
after insert or update or delete on private.visit_gate_decisions
for each row execute function private.signal_organization_change();

insert into public.organization_live_state (organization_id)
select organization.id
from public.organizations organization
on conflict (organization_id) do nothing;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'organization_live_state'
  ) then
    execute 'alter publication supabase_realtime add table public.organization_live_state';
  end if;
end;
$$;

comment on table public.organization_live_state is
  'Non-sensitive per-organization revision used to notify authenticated workspaces that server data changed.';
