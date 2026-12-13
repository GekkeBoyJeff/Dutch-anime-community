-- pgTAP tests for scanning cards at a meetup (migration scan_cards_at_meetups): who may scan at a meetup (whoever may
-- use Apps, and the event team without Apps, who still may not scan at a con whose staff they are not on); only at a
-- published meetup on its day, also one without an end, and never at an online event; a visitor counts once, by card
-- or by name; the meetup's scans with their day; the search; that a scan at a con still points at its day; and the
-- one key per member per day of an event, without a con day.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, events and scans.

begin;

select plan(24);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9500000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-meetup-scan-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7950000000000000' || person.number,
	('e9500000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ms_stand', 'stand_staff'),
		(2, 'ms_editor', 'member'),
		(3, 'ms_member', 'member'),
		(4, 'ms_visitor_one', 'member'),
		(5, 'ms_visitor_two', 'member')
) as person (number, handle, rank);

-- The editor role plans events (edit access to Evenementen) but has no Apps.
insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle = 'ms_editor';

-- A meetup today, one today without an end, one next month, one three days ago, a draft today, an online event today,
-- and a con with a day today.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-meetup-today', 'meetup', 'published', 'Meetup vandaag', now() - interval '1 hour', now() + interval '3 hours', 'Utrecht'),
	('pgtap-meetup-no-end', 'meetup', 'published', 'Meetup zonder eind', now(), null, 'Utrecht'),
	('pgtap-meetup-later', 'meetup', 'published', 'Meetup later', now() + interval '30 days', now() + interval '30 days 4 hours', 'Utrecht'),
	('pgtap-meetup-past', 'meetup', 'published', 'Meetup geweest', now() - interval '3 days', now() - interval '3 days' + interval '4 hours', 'Utrecht'),
	('pgtap-meetup-draft', 'meetup', 'concept', 'Meetup in de planning', now(), now() + interval '3 hours', 'Utrecht'),
	('pgtap-online-today', 'online', 'published', 'Online vandaag', now(), now() + interval '2 hours', 'Discord'),
	('pgtap-meetup-con', 'con', 'published', 'Con vandaag', now(), now() + interval '8 hours', 'Utrecht');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug = 'pgtap-meetup-con';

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

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = event_slug;
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.card_of(handle text)
returns uuid
language sql
security definer
as $$
	select card_token from public.members where discord_handle = handle;
$$;

create function pg_temp.today()
returns date
language sql
as $$
	select (now() at time zone 'Europe/Amsterdam')::date;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may scan at a meetup
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_stand');
select results_eq(
	format('select is_counted, scanned_on from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('ms_visitor_one')),
	format('values (true, %L::date)', pg_temp.today()),
	'whoever may use Apps scans at a published meetup on its day, and the answer says the day'
);

reset role;
select results_eq(
	format('select day_id is null, scanned_on = %L::date, is_first_visit from public.scans where event_id = %s and member_id = %s', pg_temp.today(), pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('ms_visitor_one')),
	$$values (true, true, true)$$,
	'a meetup''s scan has no con day, is on today, and is the visitor''s first visit'
);

select pg_temp.sign_in('ms_editor');
select lives_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('ms_visitor_two')),
	'the event team scans at a meetup, also without Apps'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-con'), pg_temp.card_of('ms_visitor_two')),
	'42501',
	null,
	'but not at a con whose staff they are not on'
);

select pg_temp.sign_in('ms_member');
select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('ms_stand')),
	'42501',
	null,
	'a member who may not use Apps and does not plan events cannot scan at a meetup'
);

select throws_ok(
	format('select * from public.event_scans(%s)', pg_temp.event_id('pgtap-meetup-today')),
	'42501',
	null,
	'nor read the meetup''s scans'
);

select is_empty(
	format('select * from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), 'ms_'),
	'nor search for a visitor there'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Which meetups
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_stand');
select lives_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-no-end'), pg_temp.card_of('ms_visitor_one')),
	'a meetup without an end is scanned on the day it starts'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-later'), pg_temp.card_of('ms_visitor_one')),
	'42501',
	null,
	'nobody scans at a meetup on a later day'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-past'), pg_temp.card_of('ms_visitor_one')),
	'42501',
	null,
	'nor at a meetup that was on an earlier day'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-draft'), pg_temp.card_of('ms_visitor_one')),
	'42501',
	null,
	'nor at a draft meetup'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-online-today'), pg_temp.card_of('ms_visitor_one')),
	'42501',
	null,
	'nor at an online event, also on its day'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. Once per meetup, by card or by name
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select is_counted, scanned_on from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('ms_visitor_one')),
	format('values (false, %L::date)', pg_temp.today()),
	'the same card twice at a meetup counts once, and the answer says when'
);

select results_eq(
	format('select is_counted, is_banned is null from public.scan_member(%s, %s)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('ms_member')),
	$$values (true, true)$$,
	'a visitor found by name is counted at a meetup'
);

select results_eq(
	format('select member_id from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), 'visitor'),
	format('values (%s::bigint), (%s::bigint)', pg_temp.member_id('ms_visitor_one'), pg_temp.member_id('ms_visitor_two')),
	'whoever may scan at a meetup searches for a visitor'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. The meetup's scans
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select count(*)::int, bool_and(scanned_on = %L::date) from public.event_scans(%s)', pg_temp.today(), pg_temp.event_id('pgtap-meetup-today')),
	$$values (3, true)$$,
	'whoever may scan reads every scan of the meetup, each with its day'
);

select is(
	(select handle from public.event_scans(pg_temp.event_id('pgtap-meetup-today')) limit 1),
	'ms_member',
	'newest first'
);


-- ---------------------------------------------------------------------------------------------------
-- 5. A con as before
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select is_counted, scanned_on, visits from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-con'), pg_temp.card_of('ms_visitor_one')),
	format('values (true, %L::date, 3)', pg_temp.today()),
	'whoever may use Apps still scans at a con on its day, and the visits on the card count the meetups too'
);

reset role;
select is(
	(
		select scan.day_id = con_day.id
		from public.scans as scan
		join public.con_edition_days as con_day on con_day.event_id = scan.event_id and con_day.day = pg_temp.today()
		where scan.event_id = pg_temp.event_id('pgtap-meetup-con') and scan.member_id = pg_temp.member_id('ms_visitor_one')
	),
	true,
	'a con''s scan points at today''s day of the con'
);

select pg_temp.sign_in('ms_stand');
select results_eq(
	format('select count(*)::int from public.event_scans(%s)', pg_temp.event_id('pgtap-meetup-con')),
	$$values (1)$$,
	'the con lists only its own scans'
);


-- ---------------------------------------------------------------------------------------------------
-- 6. One scan per member per day of an event
-- ---------------------------------------------------------------------------------------------------

reset role;
select throws_ok(
	format('insert into public.scans (event_id, member_id, is_first_visit) values (%s, %s, false)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('ms_visitor_one')),
	'23505',
	null,
	'the database refuses a second scan of a member on the same day of a meetup, without a con day'
);

select lives_ok(
	format('insert into public.scans (event_id, member_id, is_first_visit, scanned_at) values (%s, %s, false, now() + interval ''1 day'')', pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('ms_visitor_one')),
	'on another day the key allows one: it is per day, and count_visit() counts once per event'
);

select is(
	(
		select scanned_on
		from public.scans
		where event_id = pg_temp.event_id('pgtap-meetup-today') and member_id = pg_temp.member_id('ms_visitor_one')
		order by scanned_at desc
		limit 1
	),
	((now() + interval '1 day') at time zone 'Europe/Amsterdam')::date,
	'the day of a scan follows from its moment, in Dutch time'
);

select ok(
	not has_function_privilege('anon', 'public.event_scans(bigint)', 'execute')
		and has_function_privilege('authenticated', 'public.event_scans(bigint)', 'execute')
		and to_regprocedure('public.con_scans(bigint)') is null,
	'event_scans, in place of con_scans, is for whoever is signed in and not for someone signed out'
);

select * from finish();

rollback;
