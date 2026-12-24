-- pgTAP tests for taking back a visit (migration undo_a_visit): whoever may scan at an event takes back today's visit
-- there, after which the card counts again when scanned; a member who may not scan cannot; a visit of an earlier day
-- of the same con stays; and only someone signed in may call it.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, events and scans.

begin;
\ir test_people.psql

select plan(8);

select pg_temp.make_member('uv_stand', 'stand_staff');
select pg_temp.make_member('uv_member');
select pg_temp.make_member('uv_visitor_one');
select pg_temp.make_member('uv_visitor_two');

-- A con with a day today, and a meetup today.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-undo-con', 'con', 'published', 'Con vandaag', now(), now() + interval '8 hours', 'Utrecht'),
	('pgtap-undo-meetup', 'meetup', 'published', 'Meetup vandaag', now() - interval '1 hour', now() + interval '3 hours', 'Utrecht');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug = 'pgtap-undo-con';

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

create function pg_temp.scan_count(event_slug text, handle text)
returns integer
language sql
security definer
as $$
	select count(*)::integer
	from public.scans
	where event_id = pg_temp.event_id(event_slug) and member_id = pg_temp.member_id(handle);
$$;

select pg_temp.sign_in('uv_stand');
select from public.scan_member_card(pg_temp.event_id('pgtap-undo-con'), pg_temp.card_of('uv_visitor_one'));
select from public.scan_member_card(pg_temp.event_id('pgtap-undo-con'), pg_temp.card_of('uv_visitor_two'));
select from public.scan_member_card(pg_temp.event_id('pgtap-undo-meetup'), pg_temp.card_of('uv_visitor_one'));


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may take a visit back
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('uv_member');
select throws_ok(
	format('select public.undo_visit(%s, %s)', pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('uv_visitor_one')),
	'42501',
	null,
	'a member who may not scan at the con cannot take a visit back'
);

select is(
	pg_temp.scan_count('pgtap-undo-con', 'uv_visitor_one'),
	1,
	'and the visit stays'
);

select pg_temp.sign_in('uv_stand');
select lives_ok(
	format('select public.undo_visit(%s, %s)', pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('uv_visitor_one')),
	'whoever may scan at the con takes today''s visit back'
);

select is(
	pg_temp.scan_count('pgtap-undo-con', 'uv_visitor_one'),
	0,
	'the visit is gone'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Only that visit
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.scan_count('pgtap-undo-con', 'uv_visitor_two') + pg_temp.scan_count('pgtap-undo-meetup', 'uv_visitor_one'),
	2,
	'another visitor''s visit at the con and the same visitor''s visit at another event stay'
);

select results_eq(
	format('select is_counted from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-undo-con'), pg_temp.card_of('uv_visitor_one')),
	$$values (true)$$,
	'scanning the card again counts the visit anew'
);

-- A visit on an earlier day of the con: the scanner shows only today's, so it is not taken back.
reset role;
insert into public.scans (event_id, member_id, is_first_visit, scanned_at)
values (pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('uv_visitor_two'), false, now() - interval '1 day');

select pg_temp.sign_in('uv_stand');
select from public.undo_visit(pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('uv_visitor_two'));

reset role;
select results_eq(
	format('select scanned_on < (now() at time zone ''Europe/Amsterdam'')::date from public.scans where event_id = %s and member_id = %s', pg_temp.event_id('pgtap-undo-con'), pg_temp.member_id('uv_visitor_two')),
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
