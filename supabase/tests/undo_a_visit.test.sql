-- pgTAP tests for taking back a visit (migration undo_a_visit): whoever may scan at an event takes back today's visit
-- there, after which the card counts again when scanned; a member who may not scan cannot; a visit of an earlier day
-- of the same con stays; and only someone signed in may call it.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, events and scans.

begin;

select plan(8);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9600000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-undo-visit-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7960000000000000' || person.number,
	('e9600000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'uv_stand', 'stand_staff'),
		(2, 'uv_member', 'member'),
		(3, 'uv_visitor_one', 'member'),
		(4, 'uv_visitor_two', 'member')
) as person (number, handle, rank);

-- A con with a day today, and a meetup today.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-undo-con', 'con', 'published', 'Con vandaag', now(), now() + interval '8 hours', 'Utrecht'),
	('pgtap-undo-meetup', 'meetup', 'published', 'Meetup vandaag', now() - interval '1 hour', now() + interval '3 hours', 'Utrecht');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug = 'pgtap-undo-con';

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
