begin;
select plan(16);

select has_column('public', 'visits', 'authorization_source', 'visit authorization source is stored');
select has_column('public', 'visits', 'authorized_companion_count', 'resident-authorized companions are stored');
select has_column('public', 'visits', 'declared_companion_count', 'visitor-declared companions are stored');
select has_column('public', 'visits', 'admitted_companion_count', 'Security-admitted companions are stored');
select has_table('private', 'visit_gate_decisions', 'confidential gate decisions are private');
select has_table('private', 'access_restrictions', 'reviewed access restrictions are private');
select has_table('public', 'resident_notifications', 'resident notifications exist');
select has_function('public', 'decide_visit_by_qr', array['bytea','text','smallint','text','text'], 'manual gate decision RPC exists');
select has_function('public', 'list_access_restrictions', array[]::text[], 'administrator restriction list RPC exists');
select has_function('public', 'create_access_restriction', array['text','text','text','text','timestamp with time zone'], 'restriction creation RPC exists');
select ok(has_function_privilege('authenticated', 'public.decide_visit_by_qr(bytea,text,smallint,text,text)', 'EXECUTE'), 'authenticated Security may call the guarded gate decision RPC');
select ok(not has_function_privilege('anon', 'public.decide_visit_by_qr(bytea,text,smallint,text,text)', 'EXECUTE'), 'anonymous users cannot make gate decisions');
select ok(has_function_privilege('authenticated', 'public.list_access_restrictions()', 'EXECUTE'), 'authenticated administrators may call the guarded restriction list');
select ok(not has_function_privilege('anon', 'public.list_access_restrictions()', 'EXECUTE'), 'anonymous users cannot list restrictions');
select ok(not has_function_privilege('service_role', 'public.list_access_restrictions()', 'EXECUTE'), 'service role cannot bypass administrator attribution');
select ok(pg_get_functiondef('public.create_access_restriction(text,text,text,text,timestamp with time zone)'::regprocedure) like '%role = ''admin''%', 'restriction creation enforces active administrator membership');

select * from finish();
rollback;
