-- pgTAP tests for a con and the con day (migration create_conventions): the three phases of the roster, the minimum
-- and the maximum per block, the blocks from the opening hours, a request "Ik kan toch niet" and its decision,
-- planning someone in, scanning a card (once per con, the first visit, whoever may scan), the packing list, and who
-- reads and writes what. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(75);

-- ---------------------------------------------------------------------------------------------------
-- Test people and cons, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d1000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-con-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '6100000000000000' || person.number,
	('d1000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'co_staff_a', 'stand_staff'),
		(2, 'co_staff_b', 'stand_staff'),
		(3, 'co_staff_d', 'stand_staff'),
		(4, 'co_member', 'member'),
		(5, 'co_manager', 'event_manager')
) as person (number, handle, rank);

-- Four cons: one whose roster is open, one whose roster is fixed, one that is today, and one from last month.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select seeded.slug, 'con', 'published', seeded.name, now() + seeded.offset_days * interval '1 day',
	now() + seeded.offset_days * interval '1 day' + interval '8 hours', 'Jaarbeurs Utrecht',
	(select id from public.members where discord_handle = 'co_manager')
from (
	values
		('pgtap-con-open', 'Con open', 10),
		('pgtap-con-fixed', 'Con fixed', 10),
		('pgtap-con-today', 'Con today', 0),
		('pgtap-con-past', 'Con past', -30)
) as seeded (slug, name, offset_days);

insert into public.events (slug, kind, status, name, starts_at, place)
values ('pgtap-con-meetup', 'meetup', 'published', 'Meetup', now() + interval '3 days', 'Den Haag');

update public.con_editions
set min_per_block = 1, max_per_block = 2, signup_closes_at = now() + interval '5 days'
where event_id = (select id from public.events where slug = 'pgtap-con-open');

update public.con_editions
set min_per_block = 2, max_per_block = 3, signup_closes_at = now() - interval '1 day'
where event_id = (select id from public.events where slug = 'pgtap-con-fixed');

update public.con_editions
set min_per_block = 1, max_per_block = 6, signup_closes_at = now() - interval '5 days'
where event_id in (select id from public.events where slug in ('pgtap-con-today', 'pgtap-con-past'));

-- The days, in Dutch time.
insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select event.id, (now() at time zone 'Europe/Amsterdam')::date + seeded.offset_days, '10:00', '17:00'
from (
	values ('pgtap-con-open', 10), ('pgtap-con-fixed', 10), ('pgtap-con-today', 0), ('pgtap-con-past', -30)
) as seeded (slug, offset_days)
join public.events as event on event.slug = seeded.slug;

-- Blocks for all but the open con (that one is made by generate_blocks below). Today's first block has started.
insert into public.blocks (day_id, starts_at, ends_at)
select day.id, seeded.starts_at, seeded.ends_at
from (
	values
		('pgtap-con-fixed', now() + interval '10 days', now() + interval '10 days 2 hours'),
		('pgtap-con-fixed', now() + interval '10 days 2 hours', now() + interval '10 days 4 hours'),
		('pgtap-con-today', now() - interval '1 hour', now() + interval '1 hour'),
		('pgtap-con-today', now() + interval '2 hours', now() + interval '4 hours'),
		('pgtap-con-past', now() - interval '30 days', now() - interval '30 days' + interval '2 hours')
) as seeded (slug, starts_at, ends_at)
join public.events as event on event.slug = seeded.slug
join public.con_edition_days as day on day.event_id = event.id;

-- The staff of the fixed, today's and last month's con.
insert into public.staff (event_id, member_id)
select event.id, member.id
from (
	values
		('pgtap-con-fixed', 'co_staff_a'),
		('pgtap-con-fixed', 'co_staff_b'),
		('pgtap-con-fixed', 'co_staff_d'),
		('pgtap-con-today', 'co_staff_a'),
		('pgtap-con-past', 'co_staff_a')
) as seeded (slug, handle)
join public.events as event on event.slug = seeded.slug
join public.members as member on member.discord_handle = seeded.handle;

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads) and the authenticated role.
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

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- The id of a test con.
create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

-- The id of a con's only day.
create function pg_temp.day_id(event_slug text)
returns bigint
language sql
as $$
	select day.id from public.con_edition_days as day where day.event_id = pg_temp.event_id(event_slug);
$$;

-- The id of the nth block (1, 2, …) of a con, in time order, read as the owner.
create function pg_temp.block_id(event_slug text, number integer)
returns bigint
language sql
security definer
as $$
	select block.id
	from public.blocks as block
	where block.day_id = pg_temp.day_id(event_slug)
	order by block.starts_at
	offset number - 1
	limit 1;
$$;

-- The staff id of a test person on a con.
create function pg_temp.staff_id(event_slug text, handle text)
returns bigint
language sql
security definer
as $$
	select staff.id
	from public.staff
	join public.members as member on member.id = staff.member_id
	where staff.event_id = pg_temp.event_id(event_slug) and member.discord_handle = handle;
$$;

-- Whether a test person stands in a block, read as the owner.
create function pg_temp.stands_in(event_slug text, number integer, handle text)
returns boolean
language sql
security definer
as $$
	select exists (
		select 1 from public.roster_entries
		where block_id = pg_temp.block_id(event_slug, number) and staff_id = pg_temp.staff_id(event_slug, handle)
	);
$$;

-- How many notifications a test person has, read as the owner.
create function pg_temp.notifications_of(handle text)
returns integer
language sql
security definer
as $$
	select count(*)::int
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle;
$$;

-- The members id of a test person, read as the owner (only Leden reads members).
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- The newest request "Ik kan toch niet" of a test person on the fixed con, read as the owner.
create function pg_temp.request_of(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.roster_withdrawals
	where staff_id = pg_temp.staff_id('pgtap-con-fixed', handle)
	order by id desc
	limit 1;
$$;

-- The card token of a test person, read as the owner.
create function pg_temp.card_of(handle text)
returns uuid
language sql
security definer
as $$
	select card_token from public.members where discord_handle = handle;
$$;

-- Runs an update as whoever is signed in and says how many rows it changed. RLS lets an update through without an
-- error when its policy hides a row; it just changes nothing.
create function pg_temp.rows_changed(statement text)
returns integer
language plpgsql
as $$
declare
	changed integer;
begin
	execute statement;
	get diagnostics changed = row_count;
	return changed;
end;
$$;

-- Fixed con: block 1 has A and B (the minimum, so no gap), block 2 has only A (a gap).
insert into public.roster_entries (block_id, staff_id)
values
	(pg_temp.block_id('pgtap-con-fixed', 1), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_a')),
	(pg_temp.block_id('pgtap-con-fixed', 1), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_b')),
	(pg_temp.block_id('pgtap-con-fixed', 2), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_a'));

-- Last month D had their card scanned already, so today is not their first visit.
insert into public.scans (event_id, day_id, member_id, is_first_visit)
select pg_temp.event_id('pgtap-con-past'), pg_temp.day_id('pgtap-con-past'), id, true
from public.members where discord_handle = 'co_staff_d';

-- Publishing the cons and adding staff told people; start the counts below from zero.
delete from public.notifications;


-- ---------------------------------------------------------------------------------------------------
-- RLS, grants and the settings row
-- ---------------------------------------------------------------------------------------------------

select is(
	(
		select count(*)::int from pg_tables
		where schemaname = 'public' and rowsecurity and tablename in (
			'con_editions', 'con_edition_days', 'blocks', 'staff', 'staff_days', 'roster_entries', 'roster_withdrawals',
			'packing_list', 'scans'
		)
	),
	9,
	'RLS is enabled on the nine con tables'
);

select is(
	(select count(*)::int from public.con_editions where event_id in (select id from public.events where slug like 'pgtap-con-%')),
	4,
	'every con gets its settings row, a meetup none'
);

set local role anon;
select throws_ok('select * from public.con_editions', '42501', null, 'anon reads no other con settings than the ticket');
select throws_ok('select * from public.scans', '42501', null, 'anon reads no scans');
reset role;


-- ---------------------------------------------------------------------------------------------------
-- The phases
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_member');
select is(public.roster_phase(pg_temp.event_id('pgtap-con-open')), 'open', 'before the closing date the roster is open');
select is(public.roster_phase(pg_temp.event_id('pgtap-con-fixed')), 'fixed', 'after the closing date it is fixed');
select is(public.roster_phase(pg_temp.event_id('pgtap-con-today')), 'on_the_day', 'from the first day it is on the day');


-- ---------------------------------------------------------------------------------------------------
-- Setting up a con: days, blocks, staff
-- ---------------------------------------------------------------------------------------------------

select is((select count(*)::int from public.con_edition_days where event_id = pg_temp.event_id('pgtap-con-open')), 1, 'a member reads the days of a con');
select is((select count(*)::int from public.staff where event_id = pg_temp.event_id('pgtap-con-fixed')), 0, 'a member does not read the staff');
select is((select count(*)::int from public.con_staff(pg_temp.event_id('pgtap-con-fixed'))), 0, 'a member gets no staff names');
select is((select count(*)::int from public.scans), 0, 'a member who was never scanned reads no scans');
select throws_ok(
	format('select public.generate_blocks(%s)', pg_temp.day_id('pgtap-con-open')),
	'42501',
	null,
	'a member cannot make blocks'
);
select throws_ok(
	format('insert into public.blocks (day_id, starts_at, ends_at) values (%s, now(), now() + interval ''1 hour'')', pg_temp.day_id('pgtap-con-open')),
	'42501',
	null,
	'nobody inserts blocks directly'
);

select pg_temp.sign_in('co_staff_a');
select throws_ok(
	format('insert into public.staff (event_id, name) values (%s, ''Name Surname'')', pg_temp.event_id('pgtap-con-open')),
	'42501',
	null,
	'stand-staff cannot add staff'
);
select is(
	pg_temp.rows_changed(format('update public.con_editions set max_per_block = 50 where event_id = %s', pg_temp.event_id('pgtap-con-fixed'))),
	0,
	'stand-staff cannot change the roster settings'
);
select is((select count(*)::int from public.staff where event_id = pg_temp.event_id('pgtap-con-fixed')), 3, 'staff reads the staff of its own con');
select is((select count(*)::int from public.con_staff(pg_temp.event_id('pgtap-con-fixed'))), 3, 'staff gets the names of its own con');

select pg_temp.sign_in('co_manager');
select is(public.generate_blocks(pg_temp.day_id('pgtap-con-open')), 4, '10:00 – 17:00 in blocks of 2 hours makes four blocks');
select is(
	(select ends_at - starts_at from public.blocks where id = pg_temp.block_id('pgtap-con-open', 4)),
	interval '1 hour',
	'a day that does not end on 2 hours gets a shorter last block'
);
select lives_ok(
	format(
		'insert into public.staff (event_id, member_id) values (%1$s, %2$s), (%1$s, %3$s), (%1$s, %4$s)',
		pg_temp.event_id('pgtap-con-open'), pg_temp.member_id('co_staff_a'), pg_temp.member_id('co_staff_b'), pg_temp.member_id('co_staff_d')
	),
	'the event team adds members to the staff'
);
select is(pg_temp.notifications_of('co_staff_a'), 1, 'a member added to the staff gets a notification');
select lives_ok(
	format('insert into public.staff (event_id, name) values (%s, ''Name Surname'')', pg_temp.event_id('pgtap-con-open')),
	'the event team adds someone without an account as a name'
);
select throws_ok(
	format('insert into public.con_edition_days (event_id, day, opens_at, closes_at) values (%s, current_date + 3, ''10:00'', ''17:00'')', pg_temp.event_id('pgtap-con-meetup')),
	'42501',
	null,
	'a meetup gets no con days'
);
select is(
	pg_temp.rows_changed(format('update public.con_editions set signup_closes_at = now() + interval ''6 days'' where event_id = %s', pg_temp.event_id('pgtap-con-open'))),
	1,
	'the event team moves the closing date (Weer openzetten)'
);


-- ---------------------------------------------------------------------------------------------------
-- Open: choosing your own blocks, the maximum
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_staff_a');
select lives_ok(
	format('select public.choose_blocks(%s, true, array[%s, %s])', pg_temp.day_id('pgtap-con-open'), pg_temp.block_id('pgtap-con-open', 1), pg_temp.block_id('pgtap-con-open', 2)),
	'open: staff picks two blocks'
);
select is(
	(select can_come from public.staff_days where staff_id = pg_temp.staff_id('pgtap-con-open', 'co_staff_a')),
	true,
	'picking blocks says you can come that day'
);

select pg_temp.sign_in('co_staff_b');
select lives_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-open'), pg_temp.block_id('pgtap-con-open', 1)),
	'open: a second person joins the block'
);

select pg_temp.sign_in('co_staff_d');
select throws_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-open'), pg_temp.block_id('pgtap-con-open', 1)),
	'23514',
	'choose_blocks: the block is full',
	'open: a block at the maximum is full'
);
select lives_ok(
	format('select public.choose_blocks(%s, false, array[]::bigint[])', pg_temp.day_id('pgtap-con-open')),
	'staff says it cannot come that day'
);
select is(
	(select can_come from public.staff_days where staff_id = pg_temp.staff_id('pgtap-con-open', 'co_staff_d')),
	false,
	'"Kan niet" is kept for the day'
);

select pg_temp.sign_in('co_staff_a');
select lives_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-open'), pg_temp.block_id('pgtap-con-open', 2)),
	'open: staff leaves a block by itself'
);
select is(pg_temp.stands_in('pgtap-con-open', 1, 'co_staff_a'), false, 'and is out of it');
select throws_ok(
	format('select public.request_withdrawal(array[%s], null)', pg_temp.block_id('pgtap-con-open', 2)),
	'23514',
	'request_withdrawal: the roster is not fixed yet',
	'open: no request needed'
);

select pg_temp.sign_in('co_member');
select throws_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-open'), pg_temp.block_id('pgtap-con-open', 3)),
	'42501',
	null,
	'someone not on the staff cannot pick blocks'
);


-- ---------------------------------------------------------------------------------------------------
-- Fixed: only a gap, getting out through a request
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_staff_a');
select throws_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-fixed'), pg_temp.block_id('pgtap-con-fixed', 2)),
	'23514',
	'choose_blocks: the roster is fixed; ask the event team',
	'fixed: staff cannot leave a block by itself'
);

select pg_temp.sign_in('co_staff_d');
select throws_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-fixed'), pg_temp.block_id('pgtap-con-fixed', 1)),
	'23514',
	'choose_blocks: the roster is fixed; only a gap can be filled',
	'fixed: a block at the minimum cannot be joined'
);
select lives_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-fixed'), pg_temp.block_id('pgtap-con-fixed', 2)),
	'fixed: a gap can be filled'
);
select throws_ok(
	format('select public.request_withdrawal(array[%s], null)', pg_temp.block_id('pgtap-con-fixed', 1)),
	'23514',
	'request_withdrawal: pick your own blocks of one con',
	'a request is only for your own blocks'
);

select pg_temp.sign_in('co_staff_a');
select isnt(
	public.request_withdrawal(array[pg_temp.block_id('pgtap-con-fixed', 1)], 'Mijn trein gaat om 15:30.'),
	null,
	'fixed: staff asks "Ik kan toch niet"'
);
select is(pg_temp.notifications_of('co_manager'), 1, 'the event manager is told');
select is(pg_temp.stands_in('pgtap-con-fixed', 1, 'co_staff_a'), true, 'until the event team decides, they stay on');
select is((select count(*)::int from public.roster_withdrawals), 1, 'staff reads its own request');
select throws_ok(
	format('select public.decide_withdrawal(%s, true)', pg_temp.request_of('co_staff_a')),
	'42501',
	null,
	'staff cannot decide a request'
);

select pg_temp.sign_in('co_staff_b');
select is((select count(*)::int from public.roster_withdrawals), 0, 'other staff does not read the request');

select pg_temp.sign_in('co_manager');
select lives_ok(
	format('select public.decide_withdrawal(%s, true)', pg_temp.request_of('co_staff_a')),
	'the event team takes them off the roster (Uit het rooster)'
);
select is(pg_temp.stands_in('pgtap-con-fixed', 1, 'co_staff_a'), false, 'they are out of the block');
select is(pg_temp.stands_in('pgtap-con-fixed', 2, 'co_staff_a'), true, 'their other blocks stay');
select is(pg_temp.notifications_of('co_staff_a'), 2, 'and get a notification');
select throws_ok(
	format('select public.decide_withdrawal(%s, false)', pg_temp.request_of('co_staff_a')),
	'P0002',
	null,
	'a request is decided once'
);

select pg_temp.sign_in('co_staff_b');
select lives_ok(
	format('select public.request_withdrawal(array[%s], null)', pg_temp.block_id('pgtap-con-fixed', 1)),
	'a second request'
);
select pg_temp.sign_in('co_manager');
select lives_ok(
	format('select public.decide_withdrawal(%s, false)', pg_temp.request_of('co_staff_b')),
	'the event team keeps them on (Laten staan)'
);
select is(pg_temp.stands_in('pgtap-con-fixed', 1, 'co_staff_b'), true, 'kept on, they still stand there');


-- ---------------------------------------------------------------------------------------------------
-- Planning someone in
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id('pgtap-con-fixed', 1), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_a')),
	'the event team plans someone into a block (Inplannen)'
);
select is(pg_temp.notifications_of('co_staff_a'), 3, 'who is planned in gets a notification');
select lives_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id('pgtap-con-fixed', 1), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_d')),
	'a third person, up to the maximum'
);
select throws_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id('pgtap-con-open', 3), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_a')),
	'P0002',
	null,
	'staff of another con cannot be planned in'
);

select pg_temp.sign_in('co_staff_b');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id('pgtap-con-fixed', 2), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_b')),
	'42501',
	null,
	'staff cannot plan people in'
);


-- ---------------------------------------------------------------------------------------------------
-- On the day: what started is fixed; scanning cards
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_staff_a');
select throws_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id('pgtap-con-today'), pg_temp.block_id('pgtap-con-today', 1)),
	'23514',
	'choose_blocks: the block has started',
	'on the day: a block that started cannot be joined'
);

select is(
	(select is_counted from public.scan_member_card(pg_temp.event_id('pgtap-con-today'), pg_temp.card_of('co_member'))),
	true,
	'staff scans a card: +1 visit'
);
select is(
	(select is_first_visit from public.scans where day_id = pg_temp.day_id('pgtap-con-today') and member_id = pg_temp.member_id('co_member')),
	true,
	'a card never scanned before is a first visit'
);
select results_eq(
	format('select is_counted, visits, is_banned from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-con-today'), pg_temp.card_of('co_member')),
	$$values (false, 1, false)$$,
	'the same card again that day counts once'
);
select is(
	(select visits from public.scan_member_card(pg_temp.event_id('pgtap-con-today'), pg_temp.card_of('co_staff_d'))),
	2,
	'a card from an earlier con adds a visit'
);
select is(
	(select is_first_visit from public.scans where day_id = pg_temp.day_id('pgtap-con-today') and member_id = pg_temp.member_id('co_staff_d')),
	false,
	'and is not a first visit'
);
select throws_ok(
	format('select * from public.scan_member_card(%s, gen_random_uuid())', pg_temp.event_id('pgtap-con-today')),
	'P0002',
	null,
	'an unknown card is refused'
);
select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-con-fixed'), pg_temp.card_of('co_member')),
	'42501',
	null,
	'no scanning on a day that is not a con day'
);
select is(
	(select sum(scans)::int from public.scans_per_hour(pg_temp.event_id('pgtap-con-today'))),
	2,
	'staff reads the scans per hour'
);

-- A banned member's card still counts; the scanner only says that the person is banned (decision on con days).
reset role;
insert into public.bans (member_id, reason) values (pg_temp.member_id('co_staff_b'), 'pgTAP');
select pg_temp.sign_in('co_staff_a');
select results_eq(
	format('select is_counted, is_banned, banned_since is not null from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-con-today'), pg_temp.card_of('co_staff_b')),
	$$values (true, true, true)$$,
	'a banned member''s scan still counts, and says they are banned'
);

select pg_temp.sign_in('co_manager');
select is(
	(select is_counted from public.scan_member_card(pg_temp.event_id('pgtap-con-today'), pg_temp.card_of('co_member'))),
	false,
	'whoever may use Apps scans too (the event team), and a visitor already counted at the con is not counted again'
);

select pg_temp.sign_in('co_member');
select throws_ok(
	format('select * from public.scan_member_card(%s, %L)', pg_temp.event_id('pgtap-con-today'), pg_temp.card_of('co_staff_a')),
	'42501',
	null,
	'a member cannot scan'
);
select is((select count(*)::int from public.scans), 1, 'a member reads only their own scans');


-- ---------------------------------------------------------------------------------------------------
-- Meenemen
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_manager');
select lives_ok(
	format(
		'insert into public.packing_list (event_id, name, staff_id) values (%s, ''Banner'', %s), (%s, ''Stickers'', %s)',
		pg_temp.event_id('pgtap-con-fixed'), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_a'),
		pg_temp.event_id('pgtap-con-fixed'), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_b')
	),
	'the event team adds things to bring'
);
select is(
	pg_temp.rows_changed('update public.packing_list set is_packed = true where name = ''Banner'''),
	0,
	'the event team does not tick someone else''s things'
);

select pg_temp.sign_in('co_staff_a');
select is(
	pg_temp.rows_changed('update public.packing_list set is_packed = true'),
	1,
	'staff ticks only its own things'
);
select throws_ok(
	format('insert into public.packing_list (event_id, name, staff_id) values (%s, ''Tafelkleed'', %s)', pg_temp.event_id('pgtap-con-fixed'), pg_temp.staff_id('pgtap-con-fixed', 'co_staff_a')),
	'42501',
	null,
	'staff does not add things'
);

select pg_temp.sign_in('co_member');
select is((select count(*)::int from public.packing_list), 0, 'a member does not read the packing list');

select pg_temp.sign_out();

select * from finish();
rollback;
