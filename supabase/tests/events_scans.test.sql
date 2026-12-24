-- pgTAP tests for scanning cards: at a con (who may scan, a visitor counts once per con, the con's scans, the search
-- and who reads the scans table), taking back a visit, and at a meetup. Each group starts from the setup above it:
-- after every group but the last, the file rolls back to the savepoint shared_setup. The last group is not rolled
-- back, or finish() would find no checks at all.

begin;
\ir test_people.psql

select plan(59);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('sc_stand', 'stand_staff');
select pg_temp.make_member('sc_member');
-- The editor role plans events (edit access to Evenementen) but has no Apps.
select pg_temp.make_member('sc_editor', internal_role => 'editor');
select pg_temp.make_member('sc_visitor_one', name => 'Name Surname 4');
select pg_temp.make_member('sc_visitor_two');

-- A member without an account cannot be found or counted by name.
insert into public.members (discord_id, discord_name, discord_handle, rank)
values ('79000000000000009', 'Name Surname 9', 'sc_visitor_none', 'member');

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = event_slug;
$$;

create function pg_temp.card_of(handle text)
returns uuid
language sql
security definer
as $$
	select card_token from public.members where discord_handle = handle;
$$;

savepoint shared_setup;

-- ===================================================================================================
-- Scanning cards at a con: who may scan (whoever may use Apps, and the con's own staff of any rank; nobody else, and
-- nobody on a day that is not the con's, at a concept or at an online event); that a visitor counts once per con, also
-- when counted on an earlier day; counting a visitor found by name; the con's scans with names, newest first; the
-- search for a visitor by handle, with their name and handle; and who reads the scans table (the con's own staff, the
-- event team and the visitor, nobody else).
-- ===================================================================================================

-- Only this group has members on a con's staff.
select pg_temp.make_member('sc_crew');
select pg_temp.make_member('sc_other_crew');

-- A con with a day yesterday and one today, a concept con today, a con next month, and an online event today.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-scan-today', 'con', 'published', 'Con vandaag', now() - interval '1 day', now() + interval '8 hours', 'Utrecht'),
	('pgtap-scan-concept', 'con', 'concept', 'Con in de planning', now(), now() + interval '8 hours', 'Utrecht'),
	('pgtap-scan-later', 'con', 'published', 'Con later', now() + interval '30 days', now() + interval '30 days 8 hours', 'Utrecht'),
	('pgtap-scan-online', 'online', 'published', 'Online vandaag', now(), now() + interval '4 hours', 'Discord');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select event.id, (now() at time zone 'Europe/Amsterdam')::date + offset_days, '10:00', '17:00'
from public.events as event
cross join (values (-1), (0)) as days (offset_days)
where event.slug in ('pgtap-scan-today', 'pgtap-scan-concept');

-- An online event never has days of its own; one is added here as the owner, to show the scanner still refuses it.
insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug = 'pgtap-scan-online';

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (starts_at at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug = 'pgtap-scan-later';

-- The con's own staff: a member of rank member.
insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event, public.members as member
where event.slug = 'pgtap-scan-today' and member.discord_handle = 'sc_crew';

-- A member on the staff of another con only: the con next month.
insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event, public.members as member
where event.slug = 'pgtap-scan-later' and member.discord_handle = 'sc_other_crew';

-- Visitor two was counted yesterday.
insert into public.scans (event_id, day_id, member_id, is_first_visit, scanned_at)
select con_day.event_id, con_day.id, member.id, true, now() - interval '1 day'
from public.con_edition_days as con_day
join public.events as event on event.id = con_day.event_id
cross join public.members as member
where event.slug = 'pgtap-scan-today'
	and con_day.day = (now() at time zone 'Europe/Amsterdam')::date - 1
	and member.discord_handle = 'sc_visitor_two';

-- How many scans a member has, read as the owner: whoever may use Apps reads only their own scans from the table.
create function pg_temp.scans_of(handle text)
returns integer
language sql
security definer
as $$
	select count(*)::int from public.scans where member_id = pg_temp.member_id(handle);
$$;

-- ---------------------------------------------------------------------------------------------------
-- 1. Who may scan
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_stand');
select is(
	(select is_counted from public.scan_member_card(pg_temp.event_id('pgtap-scan-today'), pg_temp.card_of('sc_visitor_one'))),
	true,
	'whoever may use Apps scans at a con on its day, without being on its staff'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-later'), pg_temp.card_of('sc_member')),
	'42501',
	null,
	'nobody scans on a day that is not the con''s'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-concept'), pg_temp.card_of('sc_member')),
	'42501',
	null,
	'nobody scans at a concept'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-online'), pg_temp.card_of('sc_member')),
	'42501',
	null,
	'nobody scans at an online event'
);

select pg_temp.sign_in('sc_crew');
select lives_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-today'), pg_temp.card_of('sc_stand')),
	'the con''s own staff scan, also of rank member'
);

select pg_temp.sign_in('sc_member');
select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-today'), pg_temp.card_of('sc_stand')),
	'42501',
	null,
	'a member who may not use Apps and is not on the staff cannot scan'
);

select throws_ok(
	format('select * from public.event_scans(%s)', pg_temp.event_id('pgtap-scan-today')),
	'42501',
	null,
	'nor read the con''s scans'
);

select is_empty(
	format('select * from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-scan-today'), 'sc_'),
	'nor search for a visitor'
);

-- ---------------------------------------------------------------------------------------------------
-- 2. Once per con
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_stand');
select results_eq(
	format('select is_counted, scanned_at < now() - interval ''1 hour'' from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-today'), pg_temp.card_of('sc_visitor_two')),
	$$values (false, true)$$,
	'a visitor counted on an earlier day of the con is not counted again, and the answer says when they were'
);

select is(
	pg_temp.scans_of('sc_visitor_two'),
	1,
	'and no scan is added for them'
);

select results_eq(
	format('select is_counted, visits from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-scan-today'), pg_temp.card_of('sc_visitor_one')),
	$$values (false, 1)$$,
	'the same card twice on one day counts once'
);

-- ---------------------------------------------------------------------------------------------------
-- 3. A visitor found by name
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select member_id from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-scan-today'), 'visitor'),
	format('values (%s::bigint), (%s::bigint)', pg_temp.member_id('sc_visitor_one'), pg_temp.member_id('sc_visitor_two')),
	'the search finds members with an account by their handle'
);

select results_eq(
	format('select name, handle, photo_url from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-scan-today'), 'visitor_one'),
	$$values ('Name Surname 4', 'sc_visitor_one', null::text)$$,
	'the search answers with the name, the handle and the photo on the card (none here), for the face in its row'
);

select is_empty(
	format('select * from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-scan-today'), 'v'),
	'one letter finds nobody'
);

select throws_ok(
	format('select * from public.scan_member(%s, %s)', pg_temp.event_id('pgtap-scan-today'), pg_temp.member_id('sc_visitor_none')),
	'P0002',
	null,
	'a member without an account cannot be counted by name'
);

select results_eq(
	format('select is_counted, is_banned is null, banned_since is null, favourite_anime is null from public.scan_member(%s, %s)', pg_temp.event_id('pgtap-scan-today'), pg_temp.member_id('sc_member')),
	$$values (true, true, true, true)$$,
	'a visitor found by name is counted, and the answer shows no ban status or favourite anime: an id proves no visit'
);

select is(
	(select is_banned from public.scan_member_card(pg_temp.event_id('pgtap-scan-today'), pg_temp.card_of('sc_member'))),
	false,
	'a scanned card does say whether the visitor is banned'
);

select pg_temp.sign_in('sc_member');
select throws_ok(
	format('select * from public.scan_member(%s, %s)', pg_temp.event_id('pgtap-scan-today'), pg_temp.member_id('sc_stand')),
	'42501',
	null,
	'only who may scan counts a visitor by name'
);

-- ---------------------------------------------------------------------------------------------------
-- 4. The con's scans
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_stand');
select is(
	(select count(*)::int from public.event_scans(pg_temp.event_id('pgtap-scan-today'))),
	4,
	'whoever may scan reads every scan of the con'
);

select is(
	(select handle from public.event_scans(pg_temp.event_id('pgtap-scan-today')) limit 1),
	'sc_member',
	'newest first, with the visitor''s handle'
);

select is(
	(select handle from public.event_scans(pg_temp.event_id('pgtap-scan-today')) offset 3 limit 1),
	'sc_visitor_two',
	'the visitor of yesterday last'
);

reset role;
select ok(
	not has_function_privilege('anon', 'public.event_scans(bigint)', 'execute')
		and not has_function_privilege('anon', 'public.scan_member(bigint, bigint)', 'execute'),
	'someone signed out cannot call them'
);

-- ---------------------------------------------------------------------------------------------------
-- 5. Who reads the scans table
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_crew');
select is(
	(select count(*)::int from public.scans where event_id = pg_temp.event_id('pgtap-scan-today')),
	4,
	'the con''s own staff read its scans straight from the table'
);

select pg_temp.sign_in('sc_editor');
select is(
	(select count(*)::int from public.scans where event_id = pg_temp.event_id('pgtap-scan-today')),
	4,
	'and so does the event team, without being on the staff'
);

select pg_temp.sign_in('sc_visitor_two');
select results_eq(
	'select member_id from public.scans',
	format('values (%s::bigint)', pg_temp.member_id('sc_visitor_two')),
	'a member reads their own scan from the table, and no one else''s'
);

select pg_temp.sign_in('sc_stand');
select is_empty(
	format('select * from public.scans where member_id <> %s', pg_temp.member_id('sc_stand')),
	'whoever may use Apps but is neither on the staff nor on the event team reads no one else''s'
);

select pg_temp.sign_in('sc_other_crew');
select is_empty(
	format('select * from public.scans where event_id = %s', pg_temp.event_id('pgtap-scan-today')),
	'nor does the staff of another con read this con''s scans'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Taking back a visit: whoever may scan at an event takes back today's visit there, after which the card counts again
-- when scanned; a member who may not scan cannot; a visit of an earlier day of the same con stays; and only someone
-- signed in may call it.
-- ===================================================================================================

-- A con with a day today, and a meetup today.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-undo-con', 'con', 'published', 'Con vandaag', now(), now() + interval '8 hours', 'Utrecht'),
	('pgtap-undo-meetup', 'meetup', 'published', 'Meetup vandaag', now() - interval '1 hour', now() + interval '3 hours', 'Utrecht');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug = 'pgtap-undo-con';

create function pg_temp.scan_count(event_slug text, handle text)
returns integer
language sql
security definer
as $$
	select count(*)::integer
	from public.scans
	where event_id = pg_temp.event_id(event_slug) and member_id = pg_temp.member_id(handle);
$$;

select pg_temp.sign_in('sc_stand');
select from public.scan_member_card(pg_temp.event_id('pgtap-undo-con'), pg_temp.card_of('sc_visitor_one'));
select from public.scan_member_card(pg_temp.event_id('pgtap-undo-con'), pg_temp.card_of('sc_visitor_two'));
select from public.scan_member_card(pg_temp.event_id('pgtap-undo-meetup'), pg_temp.card_of('sc_visitor_one'));

-- ---------------------------------------------------------------------------------------------------
-- 1. Who may take a visit back
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_member');
select throws_ok(
	format('select public.undo_visit(%s, %s)', pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('sc_visitor_one')),
	'42501',
	null,
	'a member who may not scan at the con cannot take a visit back'
);

select is(
	pg_temp.scan_count('pgtap-undo-con', 'sc_visitor_one'),
	1,
	'and the visit stays'
);

select pg_temp.sign_in('sc_stand');
select lives_ok(
	format('select public.undo_visit(%s, %s)', pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('sc_visitor_one')),
	'whoever may scan at the con takes today''s visit back'
);

select is(
	pg_temp.scan_count('pgtap-undo-con', 'sc_visitor_one'),
	0,
	'the visit is gone'
);

-- ---------------------------------------------------------------------------------------------------
-- 2. Only that visit
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.scan_count('pgtap-undo-con', 'sc_visitor_two') + pg_temp.scan_count('pgtap-undo-meetup', 'sc_visitor_one'),
	2,
	'another visitor''s visit at the con and the same visitor''s visit at another event stay'
);

select results_eq(
	format('select is_counted from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-undo-con'), pg_temp.card_of('sc_visitor_one')),
	$$values (true)$$,
	'scanning the card again counts the visit anew'
);

-- A visit on an earlier day of the con: the scanner shows only today's, so it is not taken back.
reset role;
insert into public.scans (event_id, member_id, is_first_visit, scanned_at)
values (pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('sc_visitor_two'), false, now() - interval '1 day');

select pg_temp.sign_in('sc_stand');
select from public.undo_visit(pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('sc_visitor_two'));

reset role;
select results_eq(
	format('select scanned_on < (now() at time zone ''Europe/Amsterdam'')::date from public.scans where event_id = %s and member_id = %s', pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('sc_visitor_two')),
	$$values (true)$$,
	'only today''s visit is taken back; the one of an earlier day stays'
);

select ok(
	not has_function_privilege('anon', 'public.undo_visit(bigint, bigint)', 'execute')
		and has_function_privilege('authenticated', 'public.undo_visit(bigint, bigint)', 'execute'),
	'undo_visit is for whoever is signed in and not for someone signed out'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Scanning cards at a meetup: who may scan at a meetup (whoever may use Apps, and the event team without Apps, who
-- still may not scan at a con whose staff they are not on); only at a published meetup on its day, also one without an
-- end, and never at an online event; a visitor counts once, by card or by name; the meetup's scans with their day; the
-- search; that a scan at a con still points at its day; and the one key per member per day of an event, without a con
-- day.
-- ===================================================================================================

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

create function pg_temp.today()
returns date
language sql
as $$
	select (now() at time zone 'Europe/Amsterdam')::date;
$$;

-- ---------------------------------------------------------------------------------------------------
-- 1. Who may scan at a meetup
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_stand');
select results_eq(
	format('select is_counted, scanned_on from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('sc_visitor_one')),
	format('values (true, %L::date)', pg_temp.today()),
	'whoever may use Apps scans at a published meetup on its day, and the answer says the day'
);

reset role;
select results_eq(
	format('select day_id is null, scanned_on = %L::date, is_first_visit from public.scans where event_id = %s and member_id = %s', pg_temp.today(), pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('sc_visitor_one')),
	$$values (true, true, true)$$,
	'a meetup''s scan has no con day, is on today, and is the visitor''s first visit'
);

select pg_temp.sign_in('sc_editor');
select lives_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('sc_visitor_two')),
	'the event team scans at a meetup, also without Apps'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-con'), pg_temp.card_of('sc_visitor_two')),
	'42501',
	null,
	'but not at a con whose staff they are not on'
);

select pg_temp.sign_in('sc_member');
select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('sc_stand')),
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
	format('select * from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), 'sc_'),
	'nor search for a visitor there'
);

-- ---------------------------------------------------------------------------------------------------
-- 2. Which meetups
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sc_stand');
select lives_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-no-end'), pg_temp.card_of('sc_visitor_one')),
	'a meetup without an end is scanned on the day it starts'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-later'), pg_temp.card_of('sc_visitor_one')),
	'42501',
	null,
	'nobody scans at a meetup on a later day'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-past'), pg_temp.card_of('sc_visitor_one')),
	'42501',
	null,
	'nor at a meetup that was on an earlier day'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-draft'), pg_temp.card_of('sc_visitor_one')),
	'42501',
	null,
	'nor at a draft meetup'
);

select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-online-today'), pg_temp.card_of('sc_visitor_one')),
	'42501',
	null,
	'nor at an online event, also on its day'
);

-- ---------------------------------------------------------------------------------------------------
-- 3. Once per meetup, by card or by name
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select is_counted, scanned_on from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.card_of('sc_visitor_one')),
	format('values (false, %L::date)', pg_temp.today()),
	'the same card twice at a meetup counts once, and the answer says when'
);

select results_eq(
	format('select is_counted, is_banned is null from public.scan_member(%s, %s)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('sc_member')),
	$$values (true, true)$$,
	'a visitor found by name is counted at a meetup'
);

select results_eq(
	format('select member_id from public.search_visitors(%s, %L)', pg_temp.event_id('pgtap-meetup-today'), 'visitor'),
	format('values (%s::bigint), (%s::bigint)', pg_temp.member_id('sc_visitor_one'), pg_temp.member_id('sc_visitor_two')),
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
	'sc_member',
	'newest first'
);

-- ---------------------------------------------------------------------------------------------------
-- 5. A con as before
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select is_counted, scanned_on, visits from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-meetup-con'), pg_temp.card_of('sc_visitor_one')),
	format('values (true, %L::date, 3)', pg_temp.today()),
	'whoever may use Apps still scans at a con on its day, and the visits on the card count the meetups too'
);

reset role;
select is(
	(
		select scan.day_id = con_day.id
		from public.scans as scan
		join public.con_edition_days as con_day on con_day.event_id = scan.event_id and con_day.day = pg_temp.today()
		where scan.event_id = pg_temp.event_id('pgtap-meetup-con') and scan.member_id = pg_temp.member_id('sc_visitor_one')
	),
	true,
	'a con''s scan points at today''s day of the con'
);

select pg_temp.sign_in('sc_stand');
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
	format('insert into public.scans (event_id, member_id, is_first_visit) values (%s, %s, false)', pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('sc_visitor_one')),
	'23505',
	null,
	'the database refuses a second scan of a member on the same day of a meetup, without a con day'
);

select lives_ok(
	format('insert into public.scans (event_id, member_id, is_first_visit, scanned_at) values (%s, %s, false, now() + interval ''1 day'')', pg_temp.event_id('pgtap-meetup-today'), pg_temp.member_id('sc_visitor_one')),
	'on another day the key allows one: it is per day, and count_visit() counts once per event'
);

select is(
	(
		select scanned_on
		from public.scans
		where event_id = pg_temp.event_id('pgtap-meetup-today') and member_id = pg_temp.member_id('sc_visitor_one')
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
