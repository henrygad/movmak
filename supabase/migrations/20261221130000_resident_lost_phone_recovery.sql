begin;

create function private.revoke_resident_credentials_on_suspension()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_revoked_at timestamptz := clock_timestamp();
begin
  if old.status = 'active'::public.membership_status
    and new.status = 'suspended'::public.membership_status
    and new.role = 'host'::public.organization_role then
    update private.resident_access_credentials credential
    set revoked_at = v_revoked_at
    where credential.organization_id = new.organization_id
      and credential.resident_membership_id = new.id
      and credential.used_at is null
      and credential.revoked_at is null;

    update public.invitation_credentials credential
    set revoked_at = greatest(v_revoked_at, credential.valid_from)
    where credential.organization_id = new.organization_id
      and credential.host_membership_id = new.id
      and credential.consumed_at is null
      and credential.revoked_at is null;

    update public.host_verification_codes code
    set revoked_at = greatest(v_revoked_at, code.valid_from)
    where code.organization_id = new.organization_id
      and code.host_membership_id = new.id
      and code.revoked_at is null;
  end if;

  return new;
end;
$$;

revoke all on function private.revoke_resident_credentials_on_suspension()
  from public, anon, authenticated, service_role;

create trigger organization_memberships_revoke_resident_credentials
after update of status on public.organization_memberships
for each row execute function private.revoke_resident_credentials_on_suspension();

create function public.report_my_lost_phone(p_details text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
  report_id uuid;
begin
  select membership.id, membership.organization_id
  into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'host'
    and membership.status = 'active'
  for update;
  if not found then
    raise exception 'account recovery report is not permitted' using errcode = '42501';
  end if;

  p_details := btrim(p_details);
  if char_length(p_details) not between 10 and 2000 then
    raise exception 'account recovery details are invalid';
  end if;

  insert into public.resident_security_reports(
    organization_id, resident_membership_id, category, details
  ) values (
    actor.organization_id, actor.id, 'Lost or stolen phone or number', p_details
  ) returning id into report_id;

  update public.organization_memberships
  set status = 'suspended'::public.membership_status
  where id = actor.id and organization_id = actor.organization_id;

  perform private.write_audit_event(
    actor.organization_id,
    'membership.lost_phone_reported',
    'organization_memberships',
    actor.id,
    'authenticated_user',
    actor.id,
    pg_catalog.jsonb_build_object('security_report_id', report_id)
  );

  return report_id;
end;
$$;

revoke all on function public.report_my_lost_phone(text)
  from public, anon, service_role;
grant execute on function public.report_my_lost_phone(text) to authenticated;

comment on function public.report_my_lost_phone(text) is
  'Records a resident lost-phone report, suspends only that membership, and revokes its resident and visitor-issuance credentials.';

commit;
