begin;

create or replace function private.notify_resident_visit_gate_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  notification_event text;
  notification_message text;
  visitor_name text;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'inside'::public.visit_status then
      return new;
    end if;
    notification_event := 'checked_in';
  elsif old.status is distinct from new.status then
    if new.status = 'inside'::public.visit_status then
      notification_event := 'checked_in';
    elsif new.status = 'left'::public.visit_status then
      notification_event := 'checked_out';
    else
      return new;
    end if;
  else
    return new;
  end if;

  select visitor.full_name into visitor_name
  from public.visitors visitor
  where visitor.id = new.visitor_id
    and visitor.organization_id = new.organization_id;

  notification_message := case notification_event
    when 'checked_in' then 'Your visitor, ' || coalesce(visitor_name, new.visit_reference) || ' has entered through the gate.'
    else 'Your visitor, ' || coalesce(visitor_name, new.visit_reference) || ' has left through the gate.'
  end;

  insert into public.resident_notifications(
    organization_id, resident_membership_id, visit_id, event_type, message
  ) values (
    new.organization_id, new.host_membership_id, new.id, notification_event, notification_message
  ) on conflict do nothing;

  return new;
end;
$$;

revoke all on function private.notify_resident_visit_gate_transition()
  from public, anon, authenticated, service_role;

create trigger visits_notify_resident_gate_transition
after insert or update on public.visits
for each row execute function private.notify_resident_visit_gate_transition();

comment on function private.notify_resident_visit_gate_transition() is
  'Creates one resident inbox notification when a visitor enters or leaves, for all authorized gate workflows.';

commit;
