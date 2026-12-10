-- pgTAP tests for the module of a step in the audit log (migration add_audit_log_module): every kind of step has its
-- module, a new step gets it by itself unless its writer gave one, and Leden reads only the steps of its own module while
-- Beheer reads them all. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000001' || lpad(number::text, 2, '0'))::uuid, 'pgtap-alm' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4100000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000001' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'alm_yakuza', 'yakuza'),
		(2, 'alm_head', 'head_yakuza')
) as person (number, handle, rank);

create function pg_temp.sign_in(handle text)
returns void
language plpgsql
as $$
declare
	user_id uuid;
begin
	reset role;
	select auth_user_id into user_id from public.members where discord_handle = handle;
	perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
	set local role authenticated;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- The column and the module of every kind of step
-- ---------------------------------------------------------------------------------------------------

select has_column('public', 'audit_log', 'module', 'the log has a module per step');

select results_eq(
	$$
		select action, private.module_of_audit_action(action)::text
		from (
			values
				('warn_given'), ('warn_revoked'), ('ban_given'), ('ban_lifted'), ('note_added'), ('note_removed'),
				('link_added'), ('link_removed'), ('module_access_changed'), ('internal_role_granted'),
				('internal_role_revoked'), ('expense_claim_paid'), ('event_published'), ('post_published'),
				('page_version_approved'), ('survey_sent')
		) as step (action)
		order by action
	$$,
	$$
		values
			('ban_given', 'members'), ('ban_lifted', 'members'), ('event_published', 'events'),
			('expense_claim_paid', 'money'), ('internal_role_granted', 'manage'), ('internal_role_revoked', 'manage'),
			('link_added', 'members'), ('link_removed', 'members'), ('module_access_changed', 'manage'),
			('note_added', 'members'), ('note_removed', 'members'), ('page_version_approved', 'content'),
			('post_published', 'content'), ('survey_sent', 'content'), ('warn_given', 'members'),
			('warn_revoked', 'members')
	$$,
	'every kind of step the database writes has its module'
);

select is(private.module_of_audit_action('something_new'), null, 'a kind of step it does not name has no module');

-- ---------------------------------------------------------------------------------------------------
-- A new step gets its module by itself
-- ---------------------------------------------------------------------------------------------------

insert into public.audit_log (action, details) values ('note_added', '{"test": "alm-1"}');
insert into public.audit_log (action, details) values ('internal_role_granted', '{"test": "alm-2"}');
insert into public.audit_log (action, module, details) values ('survey_sent', 'events', '{"test": "alm-3"}');

select is(
	(select module::text from public.audit_log where details ->> 'test' = 'alm-1'),
	'members',
	'a new step gets the module of its kind'
);
select is(
	(select module::text from public.audit_log where details ->> 'test' = 'alm-3'),
	'events',
	'a module the writer gives is kept'
);
select throws_ok(
	$$update public.audit_log set module = 'money' where details ->> 'test' = 'alm-1'$$,
	'42501',
	null,
	'the log stays append-only after the migration'
);

-- ---------------------------------------------------------------------------------------------------
-- Who reads which steps
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('alm_yakuza');
select ok(
	exists (select 1 from public.audit_log where details ->> 'test' = 'alm-1'),
	'Leden reads a step of its own module'
);
select ok(
	not exists (select 1 from public.audit_log where details ->> 'test' in ('alm-2', 'alm-3')),
	'but not the steps of other modules'
);

select pg_temp.sign_in('alm_head');
select is(
	(select count(*)::int from public.audit_log where details ->> 'test' like 'alm-%'),
	3,
	'Beheer reads every step'
);

reset role;

select * from finish();

rollback;
