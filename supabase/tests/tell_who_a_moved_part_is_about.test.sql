-- pgTAP tests for a part of the programme that moves on a con day (migration tell_who_a_moved_part_is_about): its host
-- and whoever stands at the stand by then hear the new time, nobody else does, and before the con nobody is told.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(14);

-- These tests hide a roster people stand in to see that nothing tells the staff; the dashboard cannot switch it that way.
alter table public.con_editions disable trigger keep_roster_way_in_use;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9e00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-moved-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000050001', 'e9e00000-0000-4000-8000-000000000001', 'Name Surname 1', 'moved_manager', 'event_manager'),
	('79900000000050002', 'e9e00000-0000-4000-8000-000000000002', 'Name Surname 2', 'moved_first', 'member'),
	('79900000000050003', 'e9e00000-0000-4000-8000-000000000003', 'Name Surname 3', 'moved_second', 'member'),
	('79900000000050004', 'e9e00000-0000-4000-8000-000000000004', 'Name Surname 4', 'moved_third', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select 'pgtap-moved', 'con', 'published', 'Con met een quiz', now(), now() + interval '1 day', 'Utrecht', id
from public.members
where discord_handle = 'moved_manager';

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-moved';
$$;

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select pg_temp.event_id(), (now() at time zone 'Europe/Amsterdam')::date + day_offset, '10:00', '18:00'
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
select pg_temp.event_id(), id from public.members where discord_handle in ('moved_first', 'moved_second', 'moved_third');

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

-- The first stands in the first block of today, the second in the third; the third hosts the quiz.

insert into public.roster_entries (block_id, staff_id)
values
	(pg_temp.block_id(1, 1), pg_temp.staff_id('moved_first')),
	(pg_temp.block_id(1, 3), pg_temp.staff_id('moved_second'));

create function pg_temp.today()
returns date
language sql
as $$
	select (now() at time zone 'Europe/Amsterdam')::date;
$$;

insert into public.programme_items (event_id, day, starts_at, duration_minutes, title, host_member_id)
values
	(pg_temp.event_id(), pg_temp.today(), '10:30', 30, 'Quiz', (select id from public.members where discord_handle = 'moved_third')),
	(pg_temp.event_id(), pg_temp.today() + 1, '10:30', 30, 'Karaoke', (select id from public.members where discord_handle = 'moved_third'));

create function pg_temp.told(handle text)
returns text
language sql
security definer
as $$
	select string_agg(notification.title || ' | ' || notification.body, ' ; ' order by notification.id)
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.href like '%deel=programma';
$$;

select pg_temp.sign_in('moved_manager');
select lives_ok($call$ update public.programme_items set title = 'Anime Quiz', note = 'Bij de stand' where title = 'Quiz' $call$, 'Another title');
select is(pg_temp.told('moved_third'), null, 'Tells nobody');
select lives_ok($call$ update public.programme_items set starts_at = '15:30' where title = 'Anime Quiz' $call$, 'Another time');
select is(pg_temp.told('moved_third'), 'Anime Quiz begint om 15:30 | Was 10:30 · Con met een quiz', 'Tells the host');
select is(pg_temp.told('moved_second'), 'Anime Quiz begint om 15:30 | Was 10:30 · Con met een quiz', 'And who stands there by then');
select is(pg_temp.told('moved_first'), null, 'Not who stands there earlier');
select is(pg_temp.told('moved_manager'), null, 'Nor who moved it');
select lives_ok($call$ update public.programme_items set duration_minutes = 60 where title = 'Anime Quiz' $call$, 'A longer part');
select ok(pg_temp.told('moved_third') like '%; Anime Quiz duurt tot 16:30 | Con met een quiz', 'Says until when');
select lives_ok($call$ update public.programme_items set starts_at = '12:00' where title = 'Karaoke' $call$, 'A part of tomorrow');
select matches(pg_temp.told('moved_third'), '; Karaoke begint [a-z]+ 12:00 \| Was [a-z]+ 10:30 · Con met een quiz$', 'Tells its host too, with the day');
reset role;
update public.con_edition_days set day = day - 30 where event_id = pg_temp.event_id();
delete from public.notifications where href like '%deel=programma';
select pg_temp.sign_in('moved_manager');
select lives_ok($call$ update public.programme_items set starts_at = '13:00' where title = 'Anime Quiz' $call$, 'A part of a con that is not on now');
select is(pg_temp.told('moved_third'), null, 'Tells nobody');
reset role;
update public.con_edition_days set day = day + 30 where event_id = pg_temp.event_id();

-- A roster that is still dealt out tells nobody where they stand.

reset role;
update public.con_editions set team_fills_roster = true, roster_sent_at = null where event_id = pg_temp.event_id();
delete from public.notifications where href like '%deel=programma';
select pg_temp.sign_in('moved_manager');
update public.programme_items set starts_at = '15:00' where title = 'Anime Quiz';
select is(pg_temp.told('moved_second'), null, 'While the roster is dealt out only the host is told');

select * from finish();

rollback;
