-- pgTAP tests for the notifications the oyabun sends from "Melding versturen": who may send and count them (the oyabun
-- alone), who receives one (a member in the server with an account, each member once), the checks on the words and the
-- link, the count against the send, and the step in the audit log, which holds the title but never the text.

begin;
\ir test_people.psql

select plan(60);

-- ---------------------------------------------------------------------------------------------------
-- Test people and a helper, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('an_member');
select pg_temp.make_member('an_stand_staff', 'stand_staff');
select pg_temp.make_member('an_event_manager', 'event_manager');
select pg_temp.make_member('an_trial_yakuza', 'trial_yakuza');
select pg_temp.make_member('an_yakuza', 'yakuza');
select pg_temp.make_member('an_head_yakuza', 'head_yakuza');
select pg_temp.make_member('an_oyabun', 'oyabun');
select pg_temp.make_member('an_editor', internal_role => 'editor');
select pg_temp.make_member('an_treasurer', internal_role => 'treasurer');
select pg_temp.make_member('an_web_developer', internal_role => 'web_developer');
-- In two of the chosen groups at once.
select pg_temp.make_member('an_yakuza_treasurer', 'yakuza', 'treasurer');
-- Anyone with a Discord account can sign in: an account of someone who is not in the server, and a yakuza who left it.
select pg_temp.make_member('an_stranger');
select pg_temp.make_member('an_outside', 'yakuza');
-- A yakuza in the server who deleted their account ("Account verwijderen" forgets the member and removes the account).
select pg_temp.make_member('an_removed', 'yakuza');

-- A yakuza in the server who never signed in: a members row without an account.
insert into public.members (discord_id, discord_name, discord_handle, rank, in_server)
values (nextval('pg_temp.test_people_discord_number')::text, 'Name Surname', 'an_no_account', 'yakuza', true);

update public.members
set in_server = true
where discord_handle in (
	'an_member', 'an_stand_staff', 'an_event_manager', 'an_trial_yakuza', 'an_yakuza', 'an_head_yakuza', 'an_oyabun',
	'an_editor', 'an_treasurer', 'an_web_developer', 'an_yakuza_treasurer', 'an_removed'
);

-- Forgetting a member empties their username, so their id is kept first.
select pg_temp.member_id('an_removed') as removed_id \gset
select private.forget_member(:removed_id);

-- How many notifications from "Melding versturen" a member has, read as the owner.
create function pg_temp.announcements_of(target_member bigint)
returns integer
language sql
security definer
as $$
	select count(*)::int from public.notifications where member_id = target_member and kind = 'announcements';
$$;

-- What each test member in the server with an account got, by username, in order.
create function pg_temp.announcements_in_server()
returns table (handle text, received integer)
language sql
security definer
as $$
	select member.discord_handle, pg_temp.announcements_of(member.id)
	from public.members as member
	where member.discord_handle in (
		'an_member', 'an_stand_staff', 'an_event_manager', 'an_trial_yakuza', 'an_yakuza', 'an_head_yakuza', 'an_oyabun',
		'an_editor', 'an_treasurer', 'an_web_developer', 'an_yakuza_treasurer'
	)
	order by member.discord_handle;
$$;

-- The last notification and log step before these tests: a test reads only the rows after them, so it also passes on a
-- database where someone already sent a notification from the app.
select coalesce(max(id), 0) as notifications_before from public.notifications \gset
select coalesce(max(id), 0) as log_before from public.audit_log \gset

savepoint shared_setup;


-- ===================================================================================================
-- Who may send and count: the oyabun alone, also when called straight through the API (26)
-- ===================================================================================================

select ok(
	not has_function_privilege('anon', 'public.send_announcement(text, text, text, public.member_rank[], public.internal_role[])', 'execute')
		and not has_function_privilege('anon', 'public.count_announcement_audience(public.member_rank[], public.internal_role[])', 'execute')
		and has_function_privilege('authenticated', 'public.send_announcement(text, text, text, public.member_rank[], public.internal_role[])', 'execute')
		and has_function_privilege('authenticated', 'public.count_announcement_audience(public.member_rank[], public.internal_role[])', 'execute'),
	'only a signed-in member may call the send and the count, and they check who it is'
);
select ok(
	not has_function_privilege('authenticated', 'private.can_send_announcements()', 'execute')
		and not has_function_privilege('authenticated', 'private.announcement_audience(public.member_rank[], public.internal_role[])', 'execute')
		and not has_function_privilege('anon', 'private.announcement_audience(public.member_rank[], public.internal_role[])', 'execute')
		and not has_function_privilege('service_role', 'private.announcement_audience(public.member_rank[], public.internal_role[])', 'execute'),
	'nobody calls who may send or who receives directly'
);

select pg_temp.sign_in('an_member');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a member may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_stand_staff');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'stand-staff may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_event_manager');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'an event manager may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_trial_yakuza');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a trial yakuza may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_yakuza');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a yakuza may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_head_yakuza');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a head yakuza may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_editor');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'an editor may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_treasurer');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a treasurer may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_web_developer');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a web developer may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_stranger');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'an account outside the server may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.as_anon();
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, '42501', null, 'a visitor may not send');
select throws_ok($$select public.count_announcement_audience('{member}', '{}')$$, '42501', null, 'nor count');

select pg_temp.sign_in('an_oyabun');
select lives_ok($$select public.count_announcement_audience('{member}', '{}')$$, 'the oyabun counts');
select lives_ok($$select public.send_announcement('Titel', 'Tekst', null, '{member}', '{}')$$, 'and sends');

reset role;
rollback to shared_setup;


-- ===================================================================================================
-- Who receives: in the server and with an account, each member once; the answer and the count are the rows (10)
-- ===================================================================================================

select pg_temp.sign_in('an_oyabun');
select public.count_announcement_audience(enum_range(null::public.member_rank), '{}') as everyone_counted \gset
select public.send_announcement('Aan iedereen', 'Tekst', null, enum_range(null::public.member_rank), '{}') as everyone_reached \gset
reset role;

select results_eq(
	$$select * from pg_temp.announcements_in_server()$$,
	$$
		values
			('an_editor', 1), ('an_event_manager', 1), ('an_head_yakuza', 1), ('an_member', 1), ('an_oyabun', 1),
			('an_stand_staff', 1), ('an_treasurer', 1), ('an_trial_yakuza', 1), ('an_web_developer', 1), ('an_yakuza', 1),
			('an_yakuza_treasurer', 1)
	$$,
	'everyone: every member in the server with an account gets it once, the sender too'
);
select is(
	pg_temp.announcements_of(pg_temp.member_id('an_stranger')) + pg_temp.announcements_of(pg_temp.member_id('an_outside')),
	0,
	'an account outside the server gets nothing'
);
select is(pg_temp.announcements_of(pg_temp.member_id('an_no_account')), 0, 'a member without an account gets nothing');
select is(pg_temp.announcements_of(:removed_id), 0, 'a member who deleted their account gets nothing');
select is(
	:everyone_reached,
	(select count(*)::int from public.notifications where kind = 'announcements' and id > :notifications_before),
	'the answer is the number of rows it wrote'
);
select is(:everyone_counted, :everyone_reached, 'the count before sending is what the send reaches');

select pg_temp.sign_in('an_oyabun');
select public.count_announcement_audience('{yakuza,head_yakuza}', '{}') as ranks_counted \gset
select public.send_announcement('Aan twee rangen', 'Tekst', null, '{yakuza,head_yakuza}', '{}') as ranks_reached \gset
select public.count_announcement_audience('{}', '{treasurer}') as role_counted \gset
select public.send_announcement('Aan een rol', 'Tekst', null, '{}', '{treasurer}') as role_reached \gset
reset role;

select results_eq(
	$$
		select member.discord_handle, count(notification.id)::int
		from public.members as member
		join public.notifications as notification on notification.member_id = member.id
		where notification.title = 'Aan twee rangen' and member.discord_handle like 'an\_%'
		group by member.discord_handle
		order by member.discord_handle
	$$,
	$$values ('an_head_yakuza', 1), ('an_yakuza', 1), ('an_yakuza_treasurer', 1)$$,
	'two ranks: only who holds one of them, in the server with an account'
);
select results_eq(
	$$
		select member.discord_handle, count(notification.id)::int
		from public.members as member
		join public.notifications as notification on notification.member_id = member.id
		where notification.title = 'Aan een rol' and member.discord_handle like 'an\_%'
		group by member.discord_handle
		order by member.discord_handle
	$$,
	$$values ('an_treasurer', 1), ('an_yakuza_treasurer', 1)$$,
	'one internal role: who holds it, whatever their rank'
);
select ok(
	:ranks_counted = :ranks_reached and :role_counted = :role_reached
		and :ranks_reached = (select count(*)::int from public.notifications where title = 'Aan twee rangen')
		and :role_reached = (select count(*)::int from public.notifications where title = 'Aan een rol'),
	'for chosen ranks and roles too, the count is the send and the rows'
);

select pg_temp.sign_in('an_oyabun');
select public.send_announcement('Rang en rol', 'Tekst', null, '{yakuza}', '{treasurer}');
reset role;

select is(
	(
		select count(*)::int
		from public.notifications
		where title = 'Rang en rol' and member_id = pg_temp.member_id('an_yakuza_treasurer')
	),
	1,
	'a member who holds a chosen rank and a chosen role gets it once'
);

rollback to shared_setup;


-- ===================================================================================================
-- The words, the link and the roles (20)
-- ===================================================================================================

select pg_temp.sign_in('an_oyabun');

select throws_ok($$select public.send_announcement('', 'Tekst', null, '{member}', '{}')$$, '23514', null, 'an empty title is refused');
select throws_ok($$select public.send_announcement(E' \n ', 'Tekst', null, '{member}', '{}')$$, '23514', null, 'and a title of only spaces');
select throws_ok($$select public.send_announcement(repeat('a', 61), 'Tekst', null, '{member}', '{}')$$, '23514', null, 'and one of 61 characters');
select throws_ok($$select public.send_announcement('Titel', '', null, '{member}', '{}')$$, '23514', null, 'an empty text is refused');
select throws_ok($$select public.send_announcement('Titel', repeat('a', 281), null, '{member}', '{}')$$, '23514', null, 'and one of 281 characters');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', 'https://x', '{member}', '{}')$$, '23514', null, 'a link to another site is refused');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', '//x', '{member}', '{}')$$, '23514', null, 'and one without its scheme');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', '/\x', '{member}', '{}')$$, '23514', null, 'and one with a backslash, which a browser reads as //');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', '/.//x', '{member}', '{}')$$, '23514', null, 'and one with // further on, which a browser makes //x by dropping the dot');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', '/a/..\/x', '{member}', '{}')$$, '23514', null, 'and one with a backslash further on');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', '/a b', '{member}', '{}')$$, '23514', null, 'a link with a space is refused');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', 'javascript:alert(1)', '{member}', '{}')$$, '23514', null, 'and a script');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', '/' || repeat('a', 300), '{member}', '{}')$$, '23514', null, 'and a link of 301 characters');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, '{}', '{}')$$, '23514', null, 'no rank or role is refused');
select throws_ok($$select public.send_announcement('Titel', 'Tekst', null, null, null)$$, '23514', null, 'and neither given');

select lives_ok(
	$$select public.send_announcement(repeat('t', 60), repeat('b', 280), '/' || repeat('a', 299), '{member}', '{}')$$,
	'a title of 60 characters, a text of 280 and a link of 300 are taken'
);
select lives_ok(
	$$select public.send_announcement('D', 'Tekst', '/dashboard/evenementen/evenement/?id=3', '{member}', '{}')$$,
	'and a title of one character, with a page of the dashboard and its query'
);
select lives_ok(
	$$select public.send_announcement(E'  Bijgesneden \n', E' Tekst\n ', ' ', '{member}', '{}')$$,
	'and words with spaces around them, without a link'
);

reset role;

select is(
	(select href from public.notifications where kind = 'announcements' and body = repeat('b', 280) limit 1),
	'/' || repeat('a', 299),
	'the link is kept as the path it is'
);
select ok(
	exists (
		select 1 from public.notifications
		where kind = 'announcements' and title = 'Bijgesneden' and body = 'Tekst' and href is null
	),
	'the words are trimmed, and an empty link becomes none'
);

rollback to shared_setup;


-- ===================================================================================================
-- The step in the audit log (4)
-- ===================================================================================================

select pg_temp.sign_in('an_oyabun');
select public.send_announcement('Nieuwe huisregels', 'Lees ze voor zaterdag, a.u.b.', '/regels/', '{yakuza,head_yakuza}', '{editor}') as logged_reached \gset
reset role;

select is(
	(select count(*)::int from public.audit_log where action = 'announcement_sent' and id > :log_before),
	1,
	'a send writes one step in the log'
);
select is(
	(select module::text from public.audit_log where action = 'announcement_sent' and id > :log_before),
	'apps',
	'under Apps, where it was sent from'
);
select is(
	(select array[actor_member_id::text, details::text] from public.audit_log where action = 'announcement_sent' and id > :log_before),
	array[
		pg_temp.member_id('an_oyabun')::text,
		jsonb_build_object(
			'title', 'Nieuwe huisregels',
			'href', '/regels/',
			'ranks', jsonb_build_array('yakuza', 'head_yakuza'),
			'internal_roles', jsonb_build_array('editor'),
			'reached', :logged_reached
		)::text
	],
	'it names the sender, the title, the link, the roles and how many it reached'
);
select ok(
	(select details::text not like '%Lees ze voor zaterdag%' from public.audit_log where action = 'announcement_sent' and id > :log_before),
	'and never the text'
);

select * from finish();

rollback;
