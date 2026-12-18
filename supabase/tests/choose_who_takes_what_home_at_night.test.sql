-- pgTAP tests for who takes what home at night (migration choose_who_takes_what_home_at_night): the event team chooses,
-- whoever gets something hears what and when it has to be back, also when that changes, and there is nothing to choose
-- after the last day. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(17);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9f00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-night-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000060001', 'e9f00000-0000-4000-8000-000000000001', 'Name Surname 1', 'night_manager', 'event_manager'),
	('79900000000060002', 'e9f00000-0000-4000-8000-000000000002', 'Name Surname 2', 'night_first', 'member'),
	('79900000000060003', 'e9f00000-0000-4000-8000-000000000003', 'Name Surname 3', 'night_second', 'member'),
	('79900000000060004', 'e9f00000-0000-4000-8000-000000000004', 'Name Surname 4', 'night_third', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select 'pgtap-night', 'con', 'published', 'Con met een nacht', now() + interval '20 days', now() + interval '21 days', 'Utrecht', id
from public.members
where discord_handle = 'night_manager';

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-night';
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
select pg_temp.event_id(), id from public.members where discord_handle in ('night_first', 'night_second', 'night_third');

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

insert into public.packing_list (event_id, name, staff_id)
select pg_temp.event_id(), name, pg_temp.staff_id('night_first')
from unnest(array['Camera', 'Prijzen', 'Banner']) as thing (name);

create function pg_temp.day_id(number integer)
returns bigint
language sql
security definer
as $$
	select id from public.con_edition_days where event_id = pg_temp.event_id() order by day offset number - 1 limit 1;
$$;

-- A list of things with who takes each, as arrange_night() takes it.
create function pg_temp.picks(things text[], handles text[])
returns jsonb
language sql
security definer
as $$
	select coalesce(jsonb_agg(jsonb_build_object(
		'item_id', (select id from public.packing_list where name = pick.thing and event_id = pg_temp.event_id()),
		'staff_id', pg_temp.staff_id(pick.handle)
	)), '[]')
	from unnest(things, handles) as pick (thing, handle);
$$;

create function pg_temp.told(handle text)
returns text
language sql
security definer
as $$
	select notification.title || ' | ' || notification.body
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title like '%vannacht%'
	order by notification.id desc
	limit 1;
$$;

select pg_temp.sign_in('night_first');
select throws_ok($call$ select public.arrange_night(pg_temp.day_id(1), '[]') $call$, '42501', null, 'Someone on the staff arranges no night');

select pg_temp.sign_in('night_manager');
select lives_ok(
	$call$ select public.arrange_night(pg_temp.day_id(1), pg_temp.picks(array['Camera', 'Prijzen'], array['night_second', 'night_second'])) $call$,
	'The event team chooses who takes what'
);
select matches(pg_temp.told('night_second'), '^Neem vannacht mee: Camera en Prijzen \| Breng het [a-z]+ 10:00 terug · Con met een nacht$', 'They hear what, and when it has to be back');
select isnt((select night_arranged_at from public.con_edition_days where id = pg_temp.day_id(1)), null, 'The night is arranged');
select is((select night_arranged_at from public.con_edition_days where id = pg_temp.day_id(2)), null, 'Only that one');
select lives_ok(
	$call$ select public.arrange_night(pg_temp.day_id(1), pg_temp.picks(array['Camera', 'Prijzen'], array['night_second', 'night_third'])) $call$,
	'It can change'
);
select matches(pg_temp.told('night_third'), '^Neem vannacht mee: Prijzen ', 'Who gets something hears it');
select matches(pg_temp.told('night_second'), '^Neem vannacht mee: Camera en Prijzen ', 'Who keeps a part is not told again');
select lives_ok($call$ select public.arrange_night(pg_temp.day_id(1), pg_temp.picks(array['Camera'], array['night_second'])) $call$, 'Less goes home');
select is(pg_temp.told('night_third'), 'Je hoeft vannacht toch niets mee te nemen | Con met een nacht', 'Who has nothing left hears that');
select is((select count(*)::integer from public.packing_nights), 1, 'One thing goes home');
select throws_ok($call$ select public.arrange_night(pg_temp.day_id(2), '[]') $call$, '23514', 'arrange_night: the con has no day after this one', 'After the last day there is no night to arrange');
select throws_ok(
	$call$ select public.arrange_night(pg_temp.day_id(1), '[{"item_id": 0, "staff_id": 0}]') $call$,
	'P0002', 'arrange_night: no such thing or staff on this con', 'Nor for a thing of another con'
);

select pg_temp.sign_in('night_first');
select is((select count(*)::integer from public.packing_nights), 1, 'The staff reads who takes what');
select throws_ok($call$ delete from public.packing_nights $call$, '42501', null, 'And changes nothing');

reset role;
delete from public.staff where id = pg_temp.staff_id('night_third');
select is((select count(*)::integer from public.packing_nights), 1, 'The thing still goes home with someone');
select pg_temp.sign_in('night_third');
select is((select count(*)::integer from public.packing_nights), 0, 'But someone who is not on the staff does not read it');

select * from finish();

rollback;
