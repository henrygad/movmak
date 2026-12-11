begin;
select plan(35);

select has_table('public', 'organization_gates', 'organization gates exist');
select has_table('private', 'resident_access_credentials', 'resident credentials are private');
select has_table('private', 'resident_access_code_attempts', 'resident code attempts are private');
select has_table('private', 'resident_access_events', 'resident movement events are private');
select has_table('public', 'resident_vehicles', 'resident vehicle registry exists');
select has_table('private', 'visit_arrival_records', 'visitor arrival mode records are private');

select has_function('public', 'issue_resident_access_credential', array['bytea'], 'QR-only resident pass issuance RPC exists');
select has_function('public', 'preview_resident_access_by_qr', array['bytea'], 'resident QR preview RPC exists');
select has_function('public', 'check_my_resident_access_credential', array['bytea'], 'resident can check the current QR credential');
select hasnt_function('public', 'issue_resident_access_credential', array['bytea','bytea'], 'legacy resident code issuance overload is removed');
select hasnt_function('public', 'check_my_resident_access_credential', array['bytea','bytea'], 'legacy resident code check overload is removed');
select hasnt_function('public', 'preview_resident_access_by_code', array['bytea'], 'resident code preview RPC is removed');
select has_function('public', 'record_resident_access', array['uuid','text','uuid','text'], 'resident movement RPC exists');
select has_function('public', 'correct_resident_access_event', array['uuid','text','text'], 'append-only correction RPC exists');
select has_function('public', 'save_my_resident_vehicle', array['uuid','text','text','text','text','text'], 'resident vehicle save RPC exists');
select has_function('public', 'review_resident_vehicle', array['uuid','text','text'], 'Security vehicle-review RPC exists');
select has_function('public', 'decide_visit_by_qr_v2', array['bytea','text','smallint','text','text','text'], 'visitor arrival decision RPC exists');
select has_function('public', 'register_gate_visit_idempotent_v2', array['uuid','text','text','boolean','text','smallint','bigint','bytea','bytea','text'], 'gate arrival registration RPC exists');

select ok(has_function_privilege('authenticated', 'public.issue_resident_access_credential(bytea)', 'EXECUTE'), 'authenticated residents may call guarded QR pass issuance');
select ok(not has_function_privilege('anon', 'public.issue_resident_access_credential(bytea)', 'EXECUTE'), 'anonymous users cannot issue resident passes');
select ok(has_function_privilege('authenticated', 'public.preview_resident_access_by_qr(bytea)', 'EXECUTE'), 'authenticated Security may call guarded QR preview');
select ok(not has_function_privilege('anon', 'public.preview_resident_access_by_qr(bytea)', 'EXECUTE'), 'anonymous users cannot preview resident passes');
select ok(has_function_privilege('authenticated', 'public.record_resident_access(uuid,text,uuid,text)', 'EXECUTE'), 'authenticated Security may call guarded movement recording');
select ok(not has_function_privilege('anon', 'public.record_resident_access(uuid,text,uuid,text)', 'EXECUTE'), 'anonymous users cannot record resident movement');
select ok(has_function_privilege('authenticated', 'public.review_resident_vehicle(uuid,text,text)', 'EXECUTE'), 'authenticated Security may call guarded vehicle review');
select ok(not has_function_privilege('anon', 'public.review_resident_vehicle(uuid,text,text)', 'EXECUTE'), 'anonymous users cannot review resident vehicles');
select ok(has_function_privilege('authenticated', 'public.decide_visit_by_qr_v2(bytea,text,smallint,text,text,text)', 'EXECUTE'), 'authenticated Security may call guarded visitor admission');
select ok(not has_function_privilege('anon', 'public.decide_visit_by_qr_v2(bytea,text,smallint,text,text,text)', 'EXECUTE'), 'anonymous users cannot record visitor arrival mode');

select ok((select relforcerowsecurity from pg_class where oid = 'private.resident_access_credentials'::regclass), 'resident credentials force RLS');
select ok((select relforcerowsecurity from pg_class where oid = 'private.resident_access_events'::regclass), 'resident movement events force RLS');
select ok((select relforcerowsecurity from pg_class where oid = 'public.resident_vehicles'::regclass), 'resident vehicles force RLS');
select ok((select relforcerowsecurity from pg_class where oid = 'private.visit_arrival_records'::regclass), 'visitor arrival records force RLS');

select has_trigger('private', 'resident_access_events', 'resident_access_events_append_only', 'resident movement history is append-only');
select has_trigger('private', 'resident_access_code_attempts', 'resident_access_code_attempts_append_only', 'resident code attempts are append-only');
select has_trigger('private', 'visit_arrival_records', 'visit_arrival_records_append_only', 'visitor arrival records are append-only');

select * from finish();
rollback;
