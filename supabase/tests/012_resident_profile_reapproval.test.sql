begin;
select plan(24);

select has_column('public', 'user_profiles', 'contact_email', 'profiles store an optional contact email');
select has_column('public', 'organization_memberships', 'profile_reapproval_required_at', 'memberships track resident reapproval');
select ok(
  has_function_privilege(
    'authenticated',
    'public.update_my_member_personal_details(text,text,text)',
    'EXECUTE'
  ),
  'authenticated members may update personal details through the protected RPC'
);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('e1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reapproval-admin@example.test', '', clock_timestamp(), '{"provider":"email","providers":["email"]}', '{}', clock_timestamp(), clock_timestamp()),
  ('e1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reapproval-security@example.test', '', clock_timestamp(), '{"provider":"email","providers":["email"]}', '{}', clock_timestamp(), clock_timestamp()),
  ('e1000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reapproval-primary@example.test', '', clock_timestamp(), '{"provider":"email","providers":["email"]}', '{}', clock_timestamp(), clock_timestamp()),
  ('e1000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reapproval-family@example.test', '', clock_timestamp(), '{"provider":"email","providers":["email"]}', '{}', clock_timestamp(), clock_timestamp());

insert into public.user_profiles (
  user_id, full_name, phone, resident_status, property_status,
  area_zone, house_number, flat_unit, address, occupancy_type
)
values
  ('e1000000-0000-0000-0000-000000000001', 'Test Administrator', '+2348000000101', null, null, null, null, null, null, null),
  ('e1000000-0000-0000-0000-000000000002', 'Test Security', '+2348000000102', null, null, null, null, null, null, null),
  ('e1000000-0000-0000-0000-000000000003', 'Primary Resident', '+2348000000103', 'primary', 'tenant', 'Zone One', '10', 'Flat A', '10, Flat A, Zone One', 'tenant'),
  ('e1000000-0000-0000-0000-000000000004', 'Family Resident', '+2348000000104', 'household_member', 'tenant', 'Zone One', '10', 'Flat A', '10, Flat A, Zone One', 'tenant');

insert into public.organizations (id, name, slug, created_by_user_id)
values (
  'e2000000-0000-0000-0000-000000000001',
  'Resident Reapproval Test',
  'resident-reapproval-test',
  'e1000000-0000-0000-0000-000000000001'
);

insert into public.organization_memberships (
  id, organization_id, user_id, role, status, created_by_user_id
)
values
  ('e3000000-0000-0000-0000-000000000001', 'e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'admin', 'active', 'e1000000-0000-0000-0000-000000000001'),
  ('e3000000-0000-0000-0000-000000000002', 'e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'security', 'active', 'e1000000-0000-0000-0000-000000000001'),
  ('e3000000-0000-0000-0000-000000000003', 'e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000003', 'host', 'active', 'e1000000-0000-0000-0000-000000000001'),
  ('e3000000-0000-0000-0000-000000000004', 'e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000004', 'host', 'active', 'e1000000-0000-0000-0000-000000000001');

update public.organization_memberships
set location_verified_at = clock_timestamp(),
    location_verified_by_membership_id = 'e3000000-0000-0000-0000-000000000002',
    approved_at = clock_timestamp(),
    approved_by_membership_id = 'e3000000-0000-0000-0000-000000000001'
where id = 'e3000000-0000-0000-0000-000000000003';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$select public.update_my_member_personal_details('Primary Resident', ' PRIMARY@EXAMPLE.TEST ', null)$$,
  'a primary resident can save a contact email without changing access'
);
reset role;

select is(
  (select contact_email from public.user_profiles where user_id = 'e1000000-0000-0000-0000-000000000003'),
  'primary@example.test',
  'contact email is normalized'
);
select is(
  (select status from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  'active'::public.membership_status,
  'contact email alone does not suspend the resident'
);
select is(
  (select profile_reapproval_required_at from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  null::timestamptz,
  'contact email alone does not require reapproval'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$select public.update_my_residence_details('landlord', 'Zone Two', '22', null)$$,
  'a primary resident can submit changed household details'
);
reset role;

select is(
  (select status from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  'suspended'::public.membership_status,
  'a protected household change suspends resident access'
);
select isnt(
  (select profile_reapproval_required_at from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  null::timestamptz,
  'a protected household change records the reapproval requirement'
);
select is(
  (select location_verified_at from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  null::timestamptz,
  'a protected household change clears Security verification'
);
select is(
  (select count(*) from public.audit_events where action = 'membership.resident_profile_reapproval_required' and target_id = 'e3000000-0000-0000-0000-000000000003'),
  1::bigint,
  'the suspension is audited'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(
  (select count(*) from public.list_pending_host_location_verifications() where verification_target_id = 'e3000000-0000-0000-0000-000000000003'),
  1::bigint,
  'Security sees the suspended resident awaiting verification'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$select public.manage_organization_membership('e2000000-0000-0000-0000-000000000001', 'e3000000-0000-0000-0000-000000000003', 'host', 'active')$$,
  'P0001',
  'resident location must be verified before reapproval',
  'Admin cannot reactivate the resident before Security verification'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$select public.verify_pending_host_location('e3000000-0000-0000-0000-000000000003', 'membership', '22, Zone Two', 'landlord')$$,
  'Security can verify the changed resident location'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$select public.manage_organization_membership('e2000000-0000-0000-0000-000000000001', 'e3000000-0000-0000-0000-000000000003', 'host', 'active')$$,
  'Admin can reactivate the resident after Security verification'
);
reset role;

select is(
  (select status from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  'active'::public.membership_status,
  'the approved resident becomes active again'
);
select is(
  (select profile_reapproval_required_at from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000003'),
  null::timestamptz,
  'Admin approval clears the reapproval marker'
);
select is(
  (select row(property_status, area_zone, house_number, flat_unit)::text from public.residential_households where primary_membership_id = 'e3000000-0000-0000-0000-000000000003'),
  '(landlord,"Zone Two",22,)',
  'Admin reapproval synchronizes the approved household residence'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$select public.update_my_member_personal_details('Updated Family Resident', ' FAMILY@EXAMPLE.TEST ', null)$$,
  'a family member can save personal contact details'
);
select throws_ok(
  $$select public.update_my_residence_details('landlord', 'Forbidden Zone', '999', 'Forbidden Flat')$$,
  '42501',
  'family members cannot change residence details',
  'a family member cannot submit residence changes'
);
reset role;

select is(
  (select contact_email from public.user_profiles where user_id = 'e1000000-0000-0000-0000-000000000004'),
  'family@example.test',
  'the family contact email is normalized'
);
select is(
  (select row(property_status, area_zone, house_number, flat_unit)::text from public.user_profiles where user_id = 'e1000000-0000-0000-0000-000000000004'),
  '(tenant,"Zone One",10,"Flat A")',
  'a family member cannot change protected household details'
);
select is(
  (select status from public.organization_memberships where id = 'e3000000-0000-0000-0000-000000000004'),
  'active'::public.membership_status,
  'a family personal-detail change does not suspend access'
);

select * from finish();
rollback;
