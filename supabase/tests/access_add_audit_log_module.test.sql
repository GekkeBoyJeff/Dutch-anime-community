-- pgTAP tests for the module of a step in the audit log (migration add_audit_log_module): every kind of step has its
-- module, a new step gets it from its action, a kind of step without a module cannot be written, and Leden reads only
-- the steps of its own module while Beheer reads them all. Everything runs in one transaction that is rolled back at
-- the end.

begin;
\ir test_people.psql

select plan(8);

-- ---------------------------------------------------------------------------------------------------
-- Test people
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('alm_yakuza', 'yakuza');
select pg_temp.make_member('alm_head', 'head_yakuza');

-- ---------------------------------------------------------------------------------------------------
-- The column and the module of every kind of step
-- ---------------------------------------------------------------------------------------------------

select has_column('public', 'audit_log', 'module', 'the log has a module per step');

select results_eq(
	$$
		select action, private.audit_action_module(action)::text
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

select throws_ok(
	$$insert into public.audit_log (action) values ('something_new')$$,
	'23502',
	null,
	'a kind of step without a module cannot be written'
);

-- ---------------------------------------------------------------------------------------------------
-- A new step gets its module by itself
-- ---------------------------------------------------------------------------------------------------

insert into public.audit_log (action, details) values ('note_added', '{"test": "alm-1"}');
insert into public.audit_log (action, details) values ('internal_role_granted', '{"test": "alm-2"}');
insert into public.audit_log (action, details) values ('survey_sent', '{"test": "alm-3"}');

select is(
	(select module::text from public.audit_log where details ->> 'test' = 'alm-1'),
	'members',
	'a new step gets the module of its kind'
);
select throws_ok(
	$$insert into public.audit_log (action, module) values ('survey_sent', 'events')$$,
	'428C9',
	null,
	'a writer cannot give a module of its own'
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
