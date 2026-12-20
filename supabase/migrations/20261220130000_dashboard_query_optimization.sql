begin;

create index visits_org_registered_idx
  on public.visits (organization_id, registered_at desc);

create function public.get_admin_dashboard_counts()
returns table (
  pending_member_count integer,
  pending_vehicle_count integer,
  open_report_count integer,
  active_gate_count integer,
  first_active_gate_name text,
  active_security_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with actor as (
    select membership.organization_id
    from public.organization_memberships as membership
    where membership.user_id = (select auth.uid())
      and membership.role = 'admin'
      and membership.status = 'active'
  )
  select
    (select count(*)::integer
      from private.organization_membership_requests as request
      where request.organization_id = actor.organization_id
        and request.status = 'pending'),
    (select count(*)::integer
      from public.resident_vehicles as vehicle
      where vehicle.organization_id = actor.organization_id
        and vehicle.status = 'pending'),
    (select count(*)::integer
      from public.resident_security_reports as report
      where report.organization_id = actor.organization_id
        and report.status <> 'resolved'),
    (select count(*)::integer
      from public.organization_gates as gate
      where gate.organization_id = actor.organization_id
        and gate.is_active),
    (select gate.name
      from public.organization_gates as gate
      where gate.organization_id = actor.organization_id
        and gate.is_active
      order by gate.name
      limit 1),
    (select count(*)::integer
      from public.organization_memberships as security_member
      where security_member.organization_id = actor.organization_id
        and security_member.role = 'security'
        and security_member.status = 'active')
  from actor;
$$;

create function public.get_admin_recent_gate_activity()
returns table (
  visit_id uuid,
  visitor_name text,
  visit_reference text,
  visit_status public.visit_status,
  registered_at timestamptz,
  checked_in_at timestamptz,
  checked_out_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with actor as (
    select membership.organization_id
    from public.organization_memberships as membership
    where membership.user_id = (select auth.uid())
      and membership.role = 'admin'
      and membership.status = 'active'
  ),
  recent_visits as (
    select visit.id, visit.organization_id, visit.visitor_id,
      visit.visit_reference, visit.status, visit.registered_at,
      visit.checked_in_at, visit.checked_out_at
    from public.visits as visit
    join actor on actor.organization_id = visit.organization_id
    order by visit.registered_at desc
    limit 500
  )
  select visit.id, coalesce(visitor.full_name, 'Unknown visitor'),
    visit.visit_reference, visit.status, visit.registered_at,
    visit.checked_in_at, visit.checked_out_at
  from recent_visits as visit
  left join public.visitors as visitor
    on visitor.id = visit.visitor_id
    and visitor.organization_id = visit.organization_id
  order by case
    when visit.status = 'left' then coalesce(visit.checked_out_at, visit.registered_at)
    when visit.status = 'inside' then coalesce(visit.checked_in_at, visit.registered_at)
    else visit.registered_at
  end desc
  limit 3;
$$;

create function public.get_security_notification_count()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor_organization_id uuid;
  pending_location_count integer;
  pending_vehicle_count integer;
begin
  select membership.organization_id into actor_organization_id
  from public.organization_memberships as membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'security'
    and membership.status = 'active';

  if not found then
    raise exception 'security notification access is not permitted'
      using errcode = '42501';
  end if;

  select count(*)::integer into pending_location_count
  from (
    select request.id
    from private.organization_membership_requests as request
    where request.organization_id = actor_organization_id
      and request.status = 'pending'
      and request.requested_role = 'host'
      and request.location_verified_at is null
    union all
    select membership.id
    from public.organization_memberships as membership
    where membership.organization_id = actor_organization_id
      and membership.role = 'host'
      and membership.location_verified_at is null
      and (
        membership.status = 'active'
        or (membership.status = 'suspended' and membership.profile_reapproval_required_at is not null)
      )
  ) as pending_locations;

  select count(*)::integer into pending_vehicle_count
  from public.resident_vehicles as vehicle
  where vehicle.organization_id = actor_organization_id
    and vehicle.status = 'pending';

  return pending_location_count + pending_vehicle_count;
end;
$$;

revoke all on function public.get_admin_dashboard_counts() from public, anon, service_role;
revoke all on function public.get_admin_recent_gate_activity() from public, anon, service_role;
revoke all on function public.get_security_notification_count() from public, anon, service_role;
grant execute on function public.get_admin_dashboard_counts() to authenticated;
grant execute on function public.get_admin_recent_gate_activity() to authenticated;
grant execute on function public.get_security_notification_count() to authenticated;

commit;
