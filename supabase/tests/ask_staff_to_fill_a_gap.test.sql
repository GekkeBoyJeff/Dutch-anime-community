-- pgTAP tests for asking the staff to fill a gap (migration ask_staff_to_fill_a_gap): the event team asks several people
-- at once, whoever says yes first stands in the block and the others hear it is arranged, also when someone was planned
-- in meanwhile; who was asked reads the ask and only their own answer. Everything runs in one transaction that is rolled
-- back at the end.

begin;

select plan(46);

-- These tests hide a roster people stand in to see that nothing tells the staff; the dashboard cannot switch it that way.
alter table public.con_editions disable trigger keep_roster_way_in_use;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9d00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-asked-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000040001', 'e9d00000-0000-4000-8000-000000000001', 'Name Surname 1', 'asked_manager', 'event_manager'),
	('79900000000040002', 'e9d00000-0000-4000-8000-000000000002', 'Name Surname 2', 'asked_first', 'member'),
	('79900000000040003', 'e9d00000-0000-4000-8000-000000000003', 'Name Surname 3', 'asked_second', 'member'),
	('79900000000040004', 'e9d00000-0000-4000-8000-000000000004', 'Name Surname 4', 'asked_third', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select 'pgtap-asked', 'con', 'published', 'Con met een gat', now() + interval '20 days', now() + interval '21 days', 'Utrecht', id
from public.members
where discord_handle = 'asked_manager';

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-asked';
$$;

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select pg_temp.event_id(), (now() at time zone 'Europe/Amsterdam')::date + 20 + day_offset, '10:00', '18:00'
from generate_series(0, 1) as day_offset;

insert into public.blocks (day_id, starts_at, ends_at)
select con_day.id,
	(con_day.day + time '10:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam',
	(con_day.day + time '12:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam'
from public.con_edition_days as con_day
cross join generate_series(0, 3) as number
where con_day.event_id = pg_temp.event_id();

-- Signing up is over, so the roster is fixed; three fit in a block.
update public.con_editions set signup_closes_at = now() - interval '1 day', max_per_block = 3, min_per_block = 1
where event_id = pg_temp.event_id();

insert into public.staff (event_id, member_id)
select pg_temp.event_id(), id from public.members where discord_handle in ('asked_first', 'asked_second', 'asked_third');

insert into public.staff (event_id, name) values (pg_temp.event_id(), 'Iemand zonder account');

create function pg_temp.block_id(day_number integer, number integer)
returns bigint
language sql
security definer
as $$
	select block.id
	from public.blocks as block
	join (
		select id, row_number() over (order by day) as place from public.con_edition_days where event_id = pg_temp.event_id()
	) as con_day on con_day.id = block.day_id and con_day.place = day_number
	order by block.starts_at
	offset number - 1
	limit 1;
$$;

create function pg_temp.staff_id(handle text)
returns bigint
language sql
security definer
as $$
	select staff.id
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.event_id = pg_temp.event_id() and coalesce(member.discord_handle, 'nobody') = handle;
$$;

-- How many rows a change touches for who is signed in: RLS leaves the others out without an error.
create function pg_temp.rows_changed(command text)
returns integer
language plpgsql
as $$
declare
	touched integer;
begin
	execute command;
	get diagnostics touched = row_count;
	return touched;
end;
$$;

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

insert into public.staff_days (staff_id, day_id, can_come)
select pg_temp.staff_id('asked_third'), day_id, false from public.blocks where id = pg_temp.block_id(2, 1);

-- One is needed per block. The first stands in the first block of day one; the others have a gap.

update public.con_editions set min_per_block = 1 where event_id = pg_temp.event_id();
insert into public.roster_entries (block_id, staff_id) values (pg_temp.block_id(1, 1), pg_temp.staff_id('asked_first'));

create function pg_temp.told(handle text)
returns text
language sql
security definer
as $$
	select notification.title || ' | ' || notification.body
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle
	order by notification.id desc
	limit 1;
$$;

create function pg_temp.ask_id(day_number integer, number integer)
returns bigint
language sql
security definer
as $$
	select id from public.shift_asks where block_id = pg_temp.block_id(day_number, number) order by id desc limit 1;
$$;

select pg_temp.sign_in('asked_first');
select throws_ok(
	$call$ select public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('asked_second')]) $call$,
	'42501', null, 'Someone on the staff asks nobody'
);

select pg_temp.sign_in('asked_manager');
select is(
	public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('asked_first'), pg_temp.staff_id('asked_second'), pg_temp.staff_id('nobody')]),
	2, 'The event team asks two at once; who has no account cannot answer, so is left out'
);
select matches(pg_temp.told('asked_first'), '^Kun je [a-z]+ tot 14:00 blijven\? \| Con met een gat · Wie het eerst ja zegt, staat erin\.$', 'Who stands right before it is asked to stay');
select matches(pg_temp.told('asked_second'), '^Kun je [a-z]+ 12:00 – 14:00 op de stand staan\?', 'Who does not is asked to stand there');
select throws_ok(
	$call$ select public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('asked_first')]) $call$,
	'P0002', 'ask_staff: nobody to ask', 'Nobody is asked twice'
);
select throws_ok(
	$call$ select public.ask_staff(pg_temp.block_id(2, 1), array[pg_temp.staff_id('asked_third')]) $call$,
	'P0002', 'ask_staff: nobody to ask', 'Nor who cannot come that day'
);
select is(public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('asked_third')]), 1, 'Another is added to the same ask');
select is((select count(*)::integer from public.shift_asks), 1, 'So there is one ask');
select is((select asked_count from public.shift_asks), 3, 'About three people');

-- Who was asked reads the ask, and only their own answer.

select pg_temp.sign_in('asked_second');
select is((select asked_count from public.shift_asks), 3, 'Who was asked reads how many were');
select is((select count(*)::integer from public.shift_ask_answers), 1, 'But only their own answer');
select is(public.answer_ask(pg_temp.ask_id(1, 2), false), false, 'One says no');
select is((select can_help from public.shift_ask_answers), false, 'Which is kept');
select is((select count(*)::integer from public.roster_entries where block_id = pg_temp.block_id(1, 2)), 0, 'And plans nobody');
select throws_ok(
	$call$ update public.shift_ask_answers set can_help = true $call$,
	'42501', null, 'An answer changes only through the function'
);

select pg_temp.sign_in('asked_first');
select is(public.answer_ask(pg_temp.ask_id(1, 2), true), true, 'The first to say yes stands in the block');
select is((select count(*)::integer from public.roster_entries where block_id = pg_temp.block_id(1, 2) and staff_id = pg_temp.staff_id('asked_first')), 1, 'In the roster too');
select matches(pg_temp.told('asked_manager'), '^Name kan tot 14:00 blijven \| [a-z]+ 12:00 – 14:00 · Con met een gat$', 'The event manager hears it');
select is((select filled_by from public.shift_asks), pg_temp.staff_id('asked_first'), 'The ask says who filled it');
select is(pg_temp.told('asked_third'), 'Al geregeld: Name staat er 12:00 – 14:00 | Je hoeft niets te doen. · Con met een gat', 'Who had not answered hears it is arranged');
select isnt(pg_temp.told('asked_second'), pg_temp.told('asked_third'), 'Who said no does not');

select pg_temp.sign_in('asked_third');
select is(public.answer_ask(pg_temp.ask_id(1, 2), true), false, 'A yes after that is too late');
select is((select count(*)::integer from public.roster_entries where block_id = pg_temp.block_id(1, 2)), 1, 'And plans nobody more');
select is(pg_temp.rows_changed($change$ update public.shift_ask_answers set read_at = now() $change$), 1, 'They mark it as seen');

-- Someone planned in meanwhile closes an ask, and an ask nobody can help with says so.

select pg_temp.sign_in('asked_manager');
select is(public.ask_staff(pg_temp.block_id(1, 3), array[pg_temp.staff_id('asked_second'), pg_temp.staff_id('asked_third')]), 2, 'Another block is asked about');
select lives_ok($call$ select public.assign_to_block(pg_temp.block_id(1, 3), array[pg_temp.staff_id('nobody')]) $call$, 'Then the event team plans someone in itself');
select isnt((select filled_at from public.shift_asks where block_id = pg_temp.block_id(1, 3)), null, 'Which closes the ask');
select is(pg_temp.told('asked_second'), 'Al geregeld: Iemand staat er 14:00 – 16:00 | Je hoeft niets te doen. · Con met een gat', 'And tells who was asked');
select is(public.ask_staff(pg_temp.block_id(1, 4), array[pg_temp.staff_id('asked_second')]), 1, 'A third block');
select pg_temp.sign_in('asked_second');
select is(public.answer_ask(pg_temp.ask_id(1, 4), false), false, 'The only one asked says no');
select matches(pg_temp.told('asked_manager'), '^Niemand die je vroeg kan \| [a-z]+ 16:00 – 18:00', 'The event manager hears that nobody can');
select pg_temp.sign_in('asked_first');
select throws_ok($call$ select public.answer_ask(pg_temp.ask_id(1, 4), true) $call$, '42501', null, 'Who was not asked cannot answer');
select is((select count(*)::integer from public.shift_asks where block_id = pg_temp.block_id(1, 4)), 0, 'Nor read the ask');

-- A block that needs two: one asked person is planned in, then another says yes.

reset role;
update public.con_editions set min_per_block = 2 where event_id = pg_temp.event_id();
delete from public.staff_days where staff_id = pg_temp.staff_id('asked_third');
select pg_temp.sign_in('asked_manager');
select is(public.ask_staff(pg_temp.block_id(2, 3), array[pg_temp.staff_id('asked_second'), pg_temp.staff_id('asked_third'), pg_temp.staff_id('asked_first')]), 3, 'Three are asked for a block that needs two');
select lives_ok($call$ select public.assign_to_block(pg_temp.block_id(2, 3), array[pg_temp.staff_id('asked_second')]) $call$, 'One of them is planned in');
select is((select filled_at from public.shift_asks where block_id = pg_temp.block_id(2, 3)), null, 'One is not enough, so the ask stays open');
select pg_temp.sign_in('asked_third');
select is(public.answer_ask(pg_temp.ask_id(2, 3), true), true, 'Another says yes');
select ok(pg_temp.told('asked_second') not like 'Al geregeld: Name staat er 14:00 – 16:00%', 'Who stands there already does not hear that there is nothing to do');
select ok(pg_temp.told('asked_first') like 'Al geregeld: Name staat er 14:00 – 16:00%', 'Who does not, does');
select pg_temp.sign_in('asked_second');
select is(public.answer_ask(pg_temp.ask_id(2, 3), true), true, 'And a late yes of who stands there is still true');

-- A roster that is dealt out again tells the staff nothing through an ask either.

reset role;
update public.con_editions set team_fills_roster = true, roster_sent_at = null where event_id = pg_temp.event_id();
select pg_temp.sign_in('asked_third');
select is((select count(*)::integer from public.shift_asks), 0, 'Who was asked does not read the ask while the roster is dealt out');
select throws_ok($call$ select public.answer_ask(pg_temp.ask_id(1, 3), true) $call$, '23514', 'answer_ask: there is no roster to join', 'Nor answers it');
select pg_temp.sign_in('asked_manager');
select is((select count(*)::integer from public.shift_asks), 4, 'The event team reads every ask');

-- Filling the place closes the ask without a word while the roster is dealt out.

reset role;
update public.con_editions set team_fills_roster = false, min_per_block = 1 where event_id = pg_temp.event_id();
select pg_temp.sign_in('asked_manager');
select is(public.ask_staff(pg_temp.block_id(2, 2), array[pg_temp.staff_id('asked_second')]), 1, 'Someone is asked about another block');
reset role;
update public.con_editions set team_fills_roster = true where event_id = pg_temp.event_id();
select pg_temp.sign_in('asked_manager');
select lives_ok($call$ select public.assign_to_block(pg_temp.block_id(2, 2), array[pg_temp.staff_id('asked_third')]) $call$, 'The event team puts someone else there while it deals out');
select ok(pg_temp.told('asked_second') not like 'Al geregeld: Name staat er 12:00 – 14:00%', 'Who was asked does not hear who stands there');

select * from finish();

rollback;
