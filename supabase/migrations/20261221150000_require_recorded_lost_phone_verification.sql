begin;

create table private.resident_account_recovery_verifications (
  report_id uuid primary key references public.resident_security_reports(id) on delete restrict,
  organization_id uuid not null,
  resident_membership_id uuid not null,
  verified_by_membership_id uuid not null,
  verification_method text not null default 'in_person'
    check (verification_method = 'in_person'),
  verified_at timestamptz not null default clock_timestamp(),
  constraint resident_account_recovery_verifications_resident_fk
    foreign key (resident_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint resident_account_recovery_verifications_verifier_fk
    foreign key (verified_by_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict
);

revoke all on table private.resident_account_recovery_verifications
  from public, anon, authenticated, service_role;

create function private.require_recorded_lost_phone_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'host'::public.organization_role
    and old.status <> 'active'::public.membership_status
    and new.status = 'active'::public.membership_status
    and exists (
      select 1
      from public.resident_security_reports report
      where report.organization_id = new.organization_id
        and report.resident_membership_id = new.id
        and report.category = 'Lost or stolen phone or number'
        and not exists (
          select 1
          from private.resident_account_recovery_verifications verification
          where verification.report_id = report.id
        )
    ) then
    if exists (
      select 1
      from private.residence_reapproval_suspensions suspension
      join public.organization_memberships primary_membership
        on primary_membership.id = suspension.primary_membership_id
       and primary_membership.organization_id = suspension.organization_id
      where suspension.member_membership_id = new.id
        and suspension.organization_id = new.organization_id
        and primary_membership.status = 'active'::public.membership_status
        and primary_membership.profile_reapproval_required_at is null
    ) then
      return old;
    end if;

    raise exception 'lost-phone recovery requires recorded in-person verification'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.require_recorded_lost_phone_verification()
  from public, anon, authenticated, service_role;

create trigger organization_memberships_require_lost_phone_verification
before update of status on public.organization_memberships
for each row execute function private.require_recorded_lost_phone_verification();

create function private.prevent_unverified_lost_phone_report_resolution()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.category = 'Lost or stolen phone or number'
    and new.status = 'resolved'
    and old.status <> 'resolved'
    and not exists (
      select 1
      from private.resident_account_recovery_verifications verification
      where verification.report_id = old.id
    ) then
    raise exception 'lost-phone report requires recorded in-person verification before resolution'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_unverified_lost_phone_report_resolution()
  from public, anon, authenticated, service_role;

create trigger resident_security_reports_require_lost_phone_verification
before update of status on public.resident_security_reports
for each row execute function private.prevent_unverified_lost_phone_report_resolution();

create function private.keep_household_members_inactive_with_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'removed' and new.status = 'active' then
    raise exception 'removed household membership cannot be restored';
  end if;

  if new.status = 'active' and not exists (
    select 1
    from public.organization_memberships membership
    where membership.id = new.membership_id
      and membership.organization_id = new.organization_id
      and membership.status = 'active'::public.membership_status
  ) then
    new.status := 'suspended';
    new.suspended_at := coalesce(new.suspended_at, clock_timestamp());
    new.updated_at := clock_timestamp();
  end if;

  return new;
end;
$$;

revoke all on function private.keep_household_members_inactive_with_membership()
  from public, anon, authenticated, service_role;

create trigger household_members_require_active_organization_membership
before update of status on public.residential_household_members
for each row execute function private.keep_household_members_inactive_with_membership();

create function public.report_lost_phone_for_member(
  p_membership_id uuid,
  p_details text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
  target record;
  report_id uuid;
begin
  select membership.id, membership.organization_id
  into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'admin'::public.organization_role
    and membership.status = 'active'::public.membership_status
  for update;
  if not found then
    raise exception 'account recovery reporting is not permitted'
      using errcode = '42501';
  end if;

  p_details := pg_catalog.btrim(p_details);
  if pg_catalog.char_length(p_details) not between 10 and 2000 then
    raise exception 'account recovery details are invalid';
  end if;

  select membership.id, membership.role, membership.status
  into target
  from public.organization_memberships membership
  where membership.id = p_membership_id
    and membership.organization_id = actor.organization_id
  for update;
  if not found or target.role <> 'host'::public.organization_role then
    raise exception 'resident membership is unavailable';
  end if;
  if target.status = 'revoked'::public.membership_status then
    raise exception 'revoked resident membership cannot enter phone recovery';
  end if;

  insert into public.resident_security_reports(
    organization_id, resident_membership_id, category, details
  ) values (
    actor.organization_id, target.id, 'Lost or stolen phone or number', p_details
  ) returning id into report_id;

  if target.status = 'active'::public.membership_status then
    update public.organization_memberships
    set status = 'suspended'::public.membership_status
    where id = target.id
      and organization_id = actor.organization_id;
  end if;

  perform private.write_audit_event(
    actor.organization_id,
    'membership.lost_phone_reported_by_admin',
    'organization_memberships',
    target.id,
    'authenticated_user',
    actor.id,
    pg_catalog.jsonb_build_object('security_report_id', report_id)
  );

  return report_id;
end;
$$;

revoke all on function public.report_lost_phone_for_member(uuid, text)
  from public, anon, service_role;
grant execute on function public.report_lost_phone_for_member(uuid, text)
  to authenticated;

create function public.verify_and_restore_lost_phone_member(
  p_report_id uuid,
  p_verified_in_person boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
  target record;
  household_review_pending boolean := false;
begin
  if p_verified_in_person is distinct from true then
    raise exception 'in-person identity verification is required'
      using errcode = '42501';
  end if;

  select membership.id, membership.organization_id
  into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'admin'::public.organization_role
    and membership.status = 'active'::public.membership_status
  for update;
  if not found then
    raise exception 'account recovery verification is not permitted'
      using errcode = '42501';
  end if;

  perform 1
  from public.resident_security_reports report
  where report.id = p_report_id
    and report.organization_id = actor.organization_id
    and report.category = 'Lost or stolen phone or number'
  for update;
  if not found then
    raise exception 'lost-phone recovery report is unavailable';
  end if;

  select membership.id, membership.role, membership.status
  into target
  from public.resident_security_reports report
  join public.organization_memberships membership
    on membership.id = report.resident_membership_id
   and membership.organization_id = report.organization_id
  where report.id = p_report_id
    and report.organization_id = actor.organization_id
  for update of membership;
  if not found
    or target.role <> 'host'::public.organization_role
    or target.status <> 'suspended'::public.membership_status then
    raise exception 'resident membership is not awaiting lost-phone recovery';
  end if;

  if exists (
    select 1
    from private.resident_account_recovery_verifications verification
    where verification.report_id = p_report_id
  ) then
    raise exception 'lost-phone identity verification is already recorded';
  end if;

  select exists (
    select 1
    from public.organization_memberships target_membership
    where target_membership.id = target.id
      and target_membership.organization_id = actor.organization_id
      and target_membership.profile_reapproval_required_at is not null
  ) or exists (
    select 1
    from private.residence_reapproval_suspensions suspension
    join public.organization_memberships primary_membership
      on primary_membership.id = suspension.primary_membership_id
     and primary_membership.organization_id = suspension.organization_id
    where suspension.member_membership_id = target.id
      and suspension.organization_id = actor.organization_id
      and primary_membership.profile_reapproval_required_at is not null
  ) into household_review_pending;

  insert into private.resident_account_recovery_verifications(
    report_id, organization_id, resident_membership_id, verified_by_membership_id
  )
  select report.id, report.organization_id, report.resident_membership_id, actor.id
  from public.resident_security_reports report
  where report.id = p_report_id;

  update public.resident_security_reports
  set status = 'resolved',
      updated_at = clock_timestamp(),
      resolved_at = coalesce(resolved_at, clock_timestamp()),
      updated_by_membership_id = actor.id
  where id = p_report_id;

  if not household_review_pending then
    update public.organization_memberships
    set status = 'active'::public.membership_status
    where id = target.id
      and organization_id = actor.organization_id;

    update public.residential_household_members
    set status = 'active', suspended_at = null, updated_at = clock_timestamp()
    where membership_id = target.id
      and organization_id = actor.organization_id
      and status = 'suspended';
  end if;

  perform private.write_audit_event(
    actor.organization_id,
    'membership.lost_phone_recovery_verified',
    'organization_memberships',
    target.id,
    'authenticated_user',
    actor.id,
    pg_catalog.jsonb_build_object(
      'security_report_id', p_report_id,
      'verification_method', 'in_person'
    )
  );

  return not household_review_pending;
end;
$$;

revoke all on function public.verify_and_restore_lost_phone_member(uuid, boolean)
  from public, anon, service_role;
grant execute on function public.verify_and_restore_lost_phone_member(uuid, boolean)
  to authenticated;

create function public.list_organization_lost_phone_verifications()
returns table (
  report_id uuid,
  verified_at timestamptz,
  verified_by_name text,
  access_restored boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select verification.report_id,
    verification.verified_at,
    coalesce(profile.full_name, 'Organization administrator'),
    membership.status = 'active'::public.membership_status
  from private.resident_account_recovery_verifications verification
  join public.organization_memberships membership
    on membership.id = verification.resident_membership_id
   and membership.organization_id = verification.organization_id
  join public.organization_memberships actor
    on actor.organization_id = verification.organization_id
   and actor.user_id = (select auth.uid())
   and actor.role = 'admin'::public.organization_role
   and actor.status = 'active'::public.membership_status
  left join public.organization_memberships verifier
    on verifier.id = verification.verified_by_membership_id
   and verifier.organization_id = verification.organization_id
  left join public.user_profiles profile on profile.user_id = verifier.user_id;
$$;

revoke all on function public.list_organization_lost_phone_verifications()
  from public, anon, service_role;
grant execute on function public.list_organization_lost_phone_verifications()
  to authenticated;

comment on table private.resident_account_recovery_verifications is
  'Records the administrator and time of the required in-person identity check for lost-phone account recovery.';
comment on function public.verify_and_restore_lost_phone_member(uuid, boolean) is
  'Requires an explicit in-person verification confirmation, records the administrator, and restores only the affected resident membership.';
comment on function public.report_lost_phone_for_member(uuid, text) is
  'Allows an active administrator to record an offline lost-phone report and suspend only the affected resident membership.';

commit;
