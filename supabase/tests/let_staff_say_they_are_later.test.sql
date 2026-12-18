-- pgTAP tests for "Ik ben later" (migration let_staff_say_they_are_later): someone on the staff says from when they are
-- there for their own shift, changes it and takes it back, only before it starts and during it; the event manager hears
-- it with their line, colleagues read the moment but not the line. Everything runs in one transaction that is rolled
-- back at the end.

begin;

select plan(21);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9c00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-later-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000030001', 'e9c00000-0000-4000-8000-000000000001', 'Name Surname 1', 'later_manager', 'event_manager'),
	('79900000000030002', 'e9c00000-0000-4000-8000-000000000002', 'Name Surname 2', 'later_first', 'member'),
	('79900000000030003', 'e9c00000-0000-4000-8000-000000000003', 'Name Surname 3', 'later_second', 'member'),
	('79900000000030004', 'e9c00000-0000-4000-8000-000000000004', 'Name Surname 4', 'later_third', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select 'pgtap-later', 'con', 'published', 'Con met vertraging', now() + interval '20 days', now() + interval '21 days', 'Utrecht', id
from public.members
where discord_handle = 'later_manager';

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-later';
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
select pg_temp.event_id(), id from public.members where discord_handle in ('later_first', 'later_second', 'later_third');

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

create function pg_temp.notification_count(handle text, title_part text)
returns integer
language sql
security definer
as $$
	select count(*)::integer
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title like '%' || title_part || '%';
$$;

-- The first stands in the first two blocks of day one and in the last, the second in the first.

insert into public.roster_entries (block_id, staff_id)
values
	(pg_temp.block_id(1, 1), pg_temp.staff_id('later_first')),
	(pg_temp.block_id(1, 2), pg_temp.staff_id('later_first')),
	(pg_temp.block_id(1, 4), pg_temp.staff_id('later_first')),
	(pg_temp.block_id(1, 1), pg_temp.staff_id('later_second'));

-- When a block starts, with some minutes added.
create function pg_temp.start_of(day_number integer, number integer, minutes integer default 0)
returns timestamptz
language sql
security definer
as $$
	select starts_at + minutes * interval '1 minute' from public.blocks where id = pg_temp.block_id(day_number, number);
$$;

create function pg_temp.told_manager()
returns text
language sql
security definer
as $$
	select notification.title || ': ' || notification.body
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = 'later_manager'
	order by notification.id desc
	limit 1;
$$;

select pg_temp.sign_in('later_first');
select lives_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1), pg_temp.start_of(1, 1, 30), ' Mijn trein heeft vertraging. ') $call$,
	'Someone on the staff says they are later'
);
select is((select arrives_at from public.late_arrivals), pg_temp.start_of(1, 1, 30), 'The moment is kept with the shift');
select is(pg_temp.told_manager(), 'Name Surname 2 is later: Rond 10:30 in plaats van 10:00 · Con met vertraging · “Mijn trein heeft vertraging.”', 'The event manager hears it, with the line');
select lives_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1), pg_temp.start_of(1, 2, 30)) $call$,
	'They change it, also to a moment in the second block of the shift'
);
select is((select string_agg(arrives_at::text, ',') from public.late_arrivals), pg_temp.start_of(1, 2, 30)::text, 'There is still one moment for the shift');
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 2), pg_temp.start_of(1, 2, 30)) $call$,
	'23514', 'report_late: that is not a shift of yours', 'The middle of a shift is no start of one'
);
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(2, 1), pg_temp.start_of(2, 1, 30)) $call$,
	'23514', 'report_late: that is not a shift of yours', 'Nor is a block they do not stand in'
);
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1), pg_temp.start_of(1, 3)) $call$,
	'23514', 'report_late: pick a moment during the shift', 'When the shift is over is too late'
);
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1), pg_temp.start_of(1, 1)) $call$,
	'23514', 'report_late: pick a moment during the shift', 'When it starts is on time'
);
select throws_ok(
	$call$ insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at) values (pg_temp.staff_id('later_second'), pg_temp.start_of(1, 1), pg_temp.start_of(1, 1, 30)) $call$,
	'42501', null, 'Nobody writes it past the function'
);

select pg_temp.sign_in('later_second');
select is((select count(*)::integer from public.late_arrivals), 1, 'A colleague reads from when they are there');
select is((select count(*)::integer from public.notifications where body like '%trein%'), 0, 'But not their line');

select pg_temp.sign_in('later_manager');
select is((select count(*)::integer from public.late_arrivals), 1, 'The event team reads it too');

select pg_temp.sign_in('later_first');
select lives_ok($call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1)) $call$, 'They take it back');
select is((select count(*)::integer from public.late_arrivals), 0, 'And it is gone');
select ok(pg_temp.told_manager() like 'Name Surname 2 is toch op tijd: % 10:00 – 14:00 · Con met vertraging', 'The event manager hears that too');

-- A shift that started, and a roster that is dealt out again.

reset role;
update public.blocks set starts_at = now() - interval '10 minutes' where id = pg_temp.block_id(1, 1);
select pg_temp.sign_in('later_first');
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1), pg_temp.start_of(1, 1, 30)) $call$,
	'23514', 'report_late: the shift has started', 'Once the shift has started it is too late to say'
);
reset role;
update public.con_editions set team_fills_roster = true, roster_sent_at = null where event_id = pg_temp.event_id();
select pg_temp.sign_in('later_first');
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 4), pg_temp.start_of(1, 4, 30)) $call$,
	'23514', 'report_late: that is not a shift of yours', 'A roster that is not sent yet does not tell that they stand there'
);
reset role;
insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at)
values (pg_temp.staff_id('later_first'), pg_temp.start_of(1, 4), pg_temp.start_of(1, 4, 30));
select pg_temp.sign_in('later_second');
select is((select count(*)::integer from public.late_arrivals), 0, 'Nor does what was said before tell a colleague');
select pg_temp.sign_in('later_first');
select is((select count(*)::integer from public.late_arrivals), 0, 'Or the one who said it');
select pg_temp.sign_in('later_manager');
select is((select count(*)::integer from public.late_arrivals), 1, 'The event team still reads it');

select * from finish();

rollback;
