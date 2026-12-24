-- pgTAP tests for warns and bans without a ticket (migration remove_ticket_from_warns_and_bans): the columns are gone,
-- give_warn and ban_member take only what a warn or ban is about now and only a signed-in member may call them, the
-- old calls with a ticket and a link no longer exist, and the log keeps what each step said. What the log says of a
-- member link is tested with migration remove_tickets, and the message in Discord a warn may point at again with
-- migration add_discord_message_to_warns_and_links. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- Test people
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('rwt_yakuza', 'yakuza');
select pg_temp.make_member('rwt_member');
select pg_temp.make_member('rwt_member2');

-- ---------------------------------------------------------------------------------------------------
-- The columns and who may call the functions
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'warns', 'ticket_id', 'a warn points at no ticket');
select hasnt_column('public', 'warns', 'discord_link', 'nor has the old column for a link');
select hasnt_column('public', 'bans', 'ticket_id', 'a ban points at no ticket');

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.give_warn(bigint, public.warn_colour, text, text)', 'execute'),
			has_function_privilege(role, 'public.ban_member(bigint, text, boolean)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false)$$,
	'only a signed-in member may call give_warn and ban_member, which decide themselves who may warn and ban'
);

-- ---------------------------------------------------------------------------------------------------
-- Warning and banning, and what the log says
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rwt_yakuza');

select lives_ok(
	format('select public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'')', pg_temp.member_id('rwt_member')),
	'a yakuza gives a warn with only its colour and reason'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, null)', pg_temp.member_id('rwt_member')),
	'42883',
	null,
	'the old warn with a ticket and a link no longer exists'
);
select lives_ok(
	format('select public.ban_member(%s, ''Tweede rode warn'')', pg_temp.member_id('rwt_member2')),
	'a yakuza bans with only a reason'
);
select throws_ok(
	format('select public.ban_member(%s, ''x'', null, true)', pg_temp.member_id('rwt_member')),
	'42883',
	null,
	'nor the old ban with a ticket'
);

reset role;
select results_eq(
	format(
		'select action, array(select key from jsonb_object_keys(details) as key order by key) from public.audit_log where subject_member_id in (%s, %s) order by action',
		pg_temp.member_id('rwt_member'),
		pg_temp.member_id('rwt_member2')
	),
	$$values
		('ban_given', array['also_in_discord', 'reason']),
		('warn_given', array['colour', 'is_combined', 'reason'])$$,
	'the log keeps what each step said'
);

select * from finish();

rollback;
