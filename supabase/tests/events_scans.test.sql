-- pgTAP tests for scanning cards at a con: who may scan, a visitor counts once per con, the con's scans and the search,
-- and taking back a visit. Each group starts from the setup above it: after every group but the last, the file rolls
-- back to the savepoint shared_setup. The last group is not rolled back, or finish() would find no checks at all.

begin;
\ir test_people.psql

select plan(30);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('sc_stand', 'stand_staff');
select pg_temp.make_member('sc_member');
select pg_temp.make_member('sc_crew');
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
-- when counted on an earlier day; counting a visitor found by name; the con's scans with names, newest first; and the
-- search for a visitor by handle, with their name and handle.
-- ===================================================================================================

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

-- Visitor two was counted yesterday.
insert into public.scans (event_id, day_id, member_id, is_first_visit, scanned_at)
select con_day.event_id, con_day.id, member.id, true, now() - interval '1 day'
from public.con_edition_days as con_day
join public.events as event on event.id = con_day.event_id
cross join public.members as member
where event.slug = 'pgtap-scan-today'
	and con_day.day = (now() at time zone 'Europe/Amsterdam')::date - 1
	and member.discord_handle = 'sc_visitor_two';

-- How many scans a member has, read as the owner: whoever scans may not read the scans table itself.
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

select * from finish();

rollback;
