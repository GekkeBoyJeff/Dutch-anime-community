-- pgTAP tests for a roster the event team fills (migration let_the_event_team_fill_the_roster): the staff passes on when
-- they can and ticks no blocks, nobody but the event team sees who stands where until the roster is sent, sending tells
-- everyone their blocks once, and a reminder reaches only who the event team names. Everything runs in one transaction
-- that is rolled back at the end.

begin;

select plan(35);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9a00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-dealt-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000010001', 'e9a00000-0000-4000-8000-000000000001', 'Name Surname 1', 'dealt_manager', 'event_manager'),
	('79900000000010002', 'e9a00000-0000-4000-8000-000000000002', 'Name Surname 2', 'dealt_first', 'member'),
	('79900000000010003', 'e9a00000-0000-4000-8000-000000000003', 'Name Surname 3', 'dealt_second', 'member'),
	('79900000000010004', 'e9a00000-0000-4000-8000-000000000004', 'Name Surname 4', 'dealt_visitor', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select slug, 'con', 'published', name, now() + interval '20 days', now() + interval '21 days', 'Utrecht',
	(select id from public.members where discord_handle = 'dealt_manager')
from (values ('pgtap-dealt', 'Con op indeling'), ('pgtap-chosen', 'Con op eigen keuze')) as con (slug, name);

create function pg_temp.event_id(event_slug text default 'pgtap-dealt')
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = event_slug;
$$;

create function pg_temp.staff_id(handle text, event_slug text default 'pgtap-dealt')
returns bigint
language sql
security definer
as $$
	select staff.id
	from public.staff
	join public.members as member on member.id = staff.member_id
	where member.discord_handle = handle and staff.event_id = pg_temp.event_id(event_slug);
$$;

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date + 20 + day_offset, '10:00', '16:00'
from public.events
cross join generate_series(0, 1) as day_offset
where slug in ('pgtap-dealt', 'pgtap-chosen');

create function pg_temp.all_staff(event_slug text default 'pgtap-dealt')
returns bigint[]
language sql
security definer
as $$
	select array_agg(id) from public.staff where event_id = pg_temp.event_id(event_slug);
$$;

create function pg_temp.day_id(number integer, event_slug text default 'pgtap-dealt')
returns bigint
language sql
security definer
as $$
	select id from public.con_edition_days where event_id = pg_temp.event_id(event_slug) order by day offset number - 1 limit 1;
$$;

insert into public.blocks (day_id, starts_at, ends_at)
select con_day.id,
	(con_day.day + time '10:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam',
	(con_day.day + time '12:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam'
from public.con_edition_days as con_day
cross join generate_series(0, 2) as number
where con_day.event_id in (pg_temp.event_id(), pg_temp.event_id('pgtap-chosen'));

create function pg_temp.block_id(day_number integer, number integer, event_slug text default 'pgtap-dealt')
returns bigint
language sql
security definer
as $$
	select id from public.blocks where day_id = pg_temp.day_id(day_number, event_slug) order by starts_at offset number - 1 limit 1;
$$;

update public.con_editions
set team_fills_roster = (event_id = pg_temp.event_id()), signup_closes_at = now() + interval '5 days'
where event_id in (pg_temp.event_id(), pg_temp.event_id('pgtap-chosen'));

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug in ('pgtap-dealt', 'pgtap-chosen') and member.discord_handle in ('dealt_first', 'dealt_second');

insert into public.staff (event_id, name) values (pg_temp.event_id(), 'Iemand zonder account');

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

create function pg_temp.told(handle text, title_part text)
returns text
language sql
security definer
as $$
	select string_agg(notification.title || ': ' || notification.body, ' | ')
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title like '%' || title_part || '%';
$$;

select is(pg_temp.told('dealt_first', 'staff van Con op indeling'), 'Je staat in de staff van Con op indeling: Geef door wanneer je kunt.', 'Who is on the staff of a dealt out roster is asked when they can');

-- The staff passes on when they can.

select pg_temp.sign_in('dealt_first');
select is(public.roster_phase(pg_temp.event_id()), 'passing', 'Until the deadline the staff passes on when they can');
select throws_ok(
	format('select public.choose_blocks(%s, true, array[%s])', pg_temp.day_id(1), pg_temp.block_id(1, 1)),
	'23514',
	'choose_blocks: the event team deals out this roster',
	'They do not tick blocks themselves'
);
select lives_ok(
	format(
		$call$ select public.pass_availability(%s, '[{"day_id": %s, "can_come": true, "available_from": "12:00", "available_until": "16:00"}, {"day_id": %s, "can_come": false}]', ' Ik kom met de trein. ') $call$,
		pg_temp.event_id(), pg_temp.day_id(1), pg_temp.day_id(2)
	),
	'They pass on a part of one day and no to the other'
);
select is(
	(select string_agg(can_come || ' ' || coalesce(available_from::text, '-'), ', ' order by day_id) from public.staff_days where staff_id = pg_temp.staff_id('dealt_first')),
	'true 12:00:00, false -',
	'Both days are kept'
);
select is((select note from public.staff_availability), 'Ik kom met de trein.', 'So is the line for the event team');
select throws_ok(
	format($call$ select public.pass_availability(%s, '[]', null) $call$, pg_temp.event_id('pgtap-chosen')),
	'23514',
	null,
	'On a con whose staff chooses there is nothing to pass on'
);

select pg_temp.sign_in('dealt_second');
select is((select count(*)::integer from public.staff_availability), 0, 'Another on the staff does not read that line');
select is((select count(*)::integer from public.staff_days where staff_id = pg_temp.staff_id('dealt_first')), 2, 'But does read who can come');

select pg_temp.sign_in('dealt_visitor');
select throws_ok(
	format($call$ select public.pass_availability(%s, '[]', null) $call$, pg_temp.event_id()),
	'42501',
	null,
	'Someone who is not on the staff passes nothing on'
);
select throws_ok(format('select public.send_roster(%s)', pg_temp.event_id()), '42501', null, 'A member sends no roster');
select throws_ok(format('select public.remind_staff(%s, %L)', pg_temp.event_id(), pg_temp.all_staff()), '42501', null, 'A member reminds nobody');

-- The event team reminds, deals out and sends.

select pg_temp.sign_in('dealt_manager');
select is(public.remind_staff(pg_temp.event_id(), array[pg_temp.staff_id('dealt_second'), pg_temp.staff_id('dealt_second', 'pgtap-chosen')]), 1, 'Only who is named on this con is reminded');
select is(pg_temp.told('dealt_first', 'Geef door'), null, 'Who is not named is left alone');
select isnt(pg_temp.told('dealt_second', 'Geef door'), null, 'Who is gets the reminder');

select lives_ok(
	format('select public.assign_to_block(%s, array[%s, %s])', pg_temp.block_id(1, 2), pg_temp.staff_id('dealt_first'), pg_temp.staff_id('dealt_second')),
	'The event team puts two in a block'
);
select lives_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 3), pg_temp.staff_id('dealt_first')),
	'And one of them in the next'
);
select is(pg_temp.told('dealt_first', 'ingepland'), null, 'Nobody is told while the roster is dealt out');
select is((select count(*)::integer from public.roster_entries where staff_id in (pg_temp.staff_id('dealt_first'), pg_temp.staff_id('dealt_second'))), 3, 'The event team reads the roster');

select pg_temp.sign_in('dealt_first');
select is((select count(*)::integer from public.roster_entries), 0, 'The staff does not, not even its own blocks');
select is((select count(*)::integer from public.staff_days where staff_id = pg_temp.staff_id('dealt_second')), 0, 'Nor does a day tell that someone is planned');
select throws_ok(
	format('select public.request_withdrawal(array[%s])', pg_temp.block_id(1, 2)),
	'23514',
	'request_withdrawal: the roster is not fixed yet',
	'Asking out of a block of their own is refused'
);
select throws_ok(
	format('select public.request_withdrawal(array[%s])', pg_temp.block_id(1, 1)),
	'23514',
	'request_withdrawal: the roster is not fixed yet',
	'In the same words as for any other block, so it does not tell where they stand'
);
select is(
	pg_temp.rows_changed($change$ delete from public.roster_entries $change$),
	0,
	'Nor does it take anyone out'
);

select pg_temp.sign_in('dealt_manager');
select is(
	pg_temp.rows_changed($change$ delete from public.roster_entries where block_id = pg_temp.block_id(1, 2) and staff_id = pg_temp.staff_id('dealt_second') $change$),
	1,
	'The event team takes someone out again before sending'
);
select is(public.send_roster(pg_temp.event_id()), 2, 'Sending tells everyone with an account');
select is(public.roster_phase(pg_temp.event_id()), 'fixed', 'After that the roster is fixed');
select ok(pg_temp.told('dealt_first', 'Je blokken voor Con op indeling') like '% 12:00 – 16:00', 'Two blocks after each other are told as one stretch');
select is(pg_temp.told('dealt_second', 'Het rooster van Con op indeling'), 'Het rooster van Con op indeling is er: Je bent deze keer niet ingedeeld.', 'Who has no block hears that too');
select throws_ok(format('select public.send_roster(%s)', pg_temp.event_id()), '23514', null, 'It is not sent twice');
select is(
	pg_temp.rows_changed($change$ delete from public.roster_entries where staff_id = pg_temp.staff_id('dealt_first') $change$),
	0,
	'Once it is sent nobody is taken out without a word'
);

select pg_temp.sign_in('dealt_first');
select is((select count(*)::integer from public.roster_entries where staff_id = pg_temp.staff_id('dealt_first')), 2, 'Now the staff reads its blocks');

-- The staff of the other con chooses. One of them passed on a part of a day before the con went back to choosing.

select public.choose_blocks(pg_temp.day_id(1, 'pgtap-chosen'), true, array[pg_temp.block_id(1, 1, 'pgtap-chosen')]);
select pg_temp.sign_in('dealt_manager');
select is(public.remind_staff(pg_temp.event_id('pgtap-chosen'), array[pg_temp.staff_id('dealt_second', 'pgtap-chosen')]), 1, 'The staff is reminded to choose');
select isnt(pg_temp.told('dealt_second', 'Kies je blokken'), null, 'In the words of a con whose staff chooses');

reset role;
insert into public.staff_days (staff_id, day_id, can_come, available_from, available_until)
values (pg_temp.staff_id('dealt_second', 'pgtap-chosen'), pg_temp.day_id(1, 'pgtap-chosen'), true, '12:00', '16:00');
select pg_temp.sign_in('dealt_second');
select lives_ok(
	format('select public.choose_blocks(%s, false, null)', pg_temp.day_id(1, 'pgtap-chosen')),
	'A no takes the part of the day with it'
);

select * from finish();

rollback;
