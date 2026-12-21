begin;

create table private.residence_reapproval_suspensions (
  organization_id uuid not null,
  primary_membership_id uuid not null,
  member_membership_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (primary_membership_id, member_membership_id),
  constraint residence_reapproval_suspensions_primary_fk
    foreign key (primary_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict,
  constraint residence_reapproval_suspensions_member_fk
    foreign key (member_membership_id, organization_id)
    references public.organization_memberships(id, organization_id) on delete restrict
);

revoke all on table private.residence_reapproval_suspensions
  from public, anon, authenticated, service_role;

create function private.pause_and_restore_household_for_residence_reapproval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
  v_now timestamptz := clock_timestamp();
begin
  if new.role <> 'host'::public.organization_role then
    return new;
  end if;

  if old.status = 'active'::public.membership_status
    and new.status = 'suspended'::public.membership_status
    and new.profile_reapproval_required_at is not null then
    select household.id into v_household_id
    from public.residential_households household
    where household.primary_membership_id = new.id
      and household.organization_id = new.organization_id
    for update;

    if v_household_id is not null then
      insert into private.residence_reapproval_suspensions(
        organization_id, primary_membership_id, member_membership_id
      )
      select new.organization_id, new.id, membership.id
      from public.residential_household_members household_member
      join public.organization_memberships membership
        on membership.id = household_member.membership_id
       and membership.organization_id = household_member.organization_id
      where household_member.household_id = v_household_id
        and household_member.organization_id = new.organization_id
        and household_member.member_kind = 'member'
        and household_member.status = 'active'
        and membership.role = 'host'::public.organization_role
        and membership.status = 'active'::public.membership_status
      on conflict (primary_membership_id, member_membership_id) do nothing;

      update public.organization_memberships membership
      set status = 'suspended'::public.membership_status
      where membership.id in (
        select suspension.member_membership_id
        from private.residence_reapproval_suspensions suspension
        where suspension.primary_membership_id = new.id
          and suspension.organization_id = new.organization_id
      )
        and membership.organization_id = new.organization_id
        and membership.status = 'active'::public.membership_status;

      update public.residential_household_members household_member
      set status = 'suspended', suspended_at = v_now, updated_at = v_now
      where household_member.household_id = v_household_id
        and household_member.organization_id = new.organization_id
        and household_member.membership_id in (
          select suspension.member_membership_id
          from private.residence_reapproval_suspensions suspension
          where suspension.primary_membership_id = new.id
            and suspension.organization_id = new.organization_id
        )
        and household_member.status = 'active';
    end if;

    return new;
  end if;

  if old.profile_reapproval_required_at is not null
    and new.profile_reapproval_required_at is null
    and new.status = 'active'::public.membership_status then
    update public.organization_memberships membership
    set status = 'active'::public.membership_status
    where membership.organization_id = new.organization_id
      and membership.status = 'suspended'::public.membership_status
      and membership.id in (
        select suspension.member_membership_id
        from private.residence_reapproval_suspensions suspension
        where suspension.primary_membership_id = new.id
          and suspension.organization_id = new.organization_id
      );

    update public.residential_household_members household_member
    set status = 'active', suspended_at = null, updated_at = v_now
    where household_member.organization_id = new.organization_id
      and household_member.status = 'suspended'
      and household_member.membership_id in (
        select suspension.member_membership_id
        from private.residence_reapproval_suspensions suspension
        where suspension.primary_membership_id = new.id
          and suspension.organization_id = new.organization_id
      );

    delete from private.residence_reapproval_suspensions suspension
    where suspension.primary_membership_id = new.id
      and suspension.organization_id = new.organization_id;
  end if;

  return new;
end;
$$;

revoke all on function private.pause_and_restore_household_for_residence_reapproval()
  from public, anon, authenticated, service_role;

create trigger organization_memberships_household_residence_reapproval
after update of status, profile_reapproval_required_at on public.organization_memberships
for each row execute function private.pause_and_restore_household_for_residence_reapproval();

comment on table private.residence_reapproval_suspensions is
  'Tracks family memberships paused by a primary resident address reapproval so only those memberships are restored after approval.';

commit;
