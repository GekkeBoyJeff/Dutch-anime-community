-- pgTAP tests for the programme of a con per day (migration put_programme_parts_on_a_day): a part stands on a day of its
-- own con, moves and goes with that day, and one for the staff only is read by the event team and the con's staff, not
-- by another member or the site. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(11);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9800000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-programme-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79800000000000001', 'e9800000-0000-4000-8000-000000000001', 'Name Surname 1', 'programme_planner', 'event_manager'),
	('79800000000000002', 'e9800000-0000-4000-8000-000000000002', 'Name Surname 2', 'programme_staff', 'member'),
	('79800000000000003', 'e9800000-0000-4000-8000-000000000003', 'Name Surname 3', 'programme_visitor', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-programme-con', 'con', 'published', 'Con met programma', '2027-12-11 10:00+01', '2027-12-12 17:00+01', 'Utrecht');

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-programme-con';
$$;

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
values
	(pg_temp.event_id(), '2027-12-11', '10:00', '18:00'),
	(pg_temp.event_id(), '2027-12-12', '10:00', '17:00');

insert into public.staff (event_id, member_id)
select pg_temp.event_id(), id from public.members where discord_handle = 'programme_staff';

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

select pg_temp.sign_in('programme_planner');

select lives_ok(
	$$ insert into public.programme_items (event_id, day, starts_at, title, is_staff_only) values
		(pg_temp.event_id(), '2027-12-11', '09:00', 'Opbouw', true),
		(pg_temp.event_id(), '2027-12-11', '13:00', 'Meet & greet', false),
		(pg_temp.event_id(), '2027-12-12', '13:00', 'Quiz', false) $$,
	'The event team puts parts on the days of the con'
);

select throws_ok(
	$$ insert into public.programme_items (event_id, day, starts_at, title) values (pg_temp.event_id(), '2027-12-20', '13:00', 'Quiz') $$,
	'23503',
	null,
	'A part cannot stand on a day the con does not have'
);

select lives_ok(
	$$ insert into public.programme_items (event_id, starts_at, title) values (pg_temp.event_id(), '12:00', 'Elke dag') $$,
	'A part may be without a day'
);

select is((select count(*)::integer from public.programme_items where event_id = pg_temp.event_id()), 4, 'The event team reads every part');

select pg_temp.sign_in('programme_staff');
select is((select count(*)::integer from public.programme_items where event_id = pg_temp.event_id()), 4, 'The staff of the con reads every part');

select pg_temp.sign_in('programme_visitor');
select is((select count(*)::integer from public.programme_items where event_id = pg_temp.event_id()), 3, 'Another member does not read the part for the staff');
select is((select count(*)::integer from public.programme_items where title = 'Opbouw' and event_id = pg_temp.event_id()), 0, 'Setting up is for the staff only');

reset role;
set local role anon;
select is((select string_agg(title, ', ' order by day, starts_at) from public.programme_items where day between '2027-12-11' and '2027-12-12'), 'Meet & greet, Quiz', 'The site reads the parts for visitors, with their day');

select pg_temp.sign_in('programme_planner');

update public.con_edition_days set day = '2027-12-10' where event_id = pg_temp.event_id() and day = '2027-12-11';
select is((select count(*)::integer from public.programme_items where event_id = pg_temp.event_id() and day = '2027-12-10'), 2, 'The parts move with their day');

delete from public.con_edition_days where event_id = pg_temp.event_id() and day = '2027-12-10';
select is((select count(*)::integer from public.programme_items where event_id = pg_temp.event_id()), 2, 'The parts of a day go with it');
select is((select count(*)::integer from public.programme_items where event_id = pg_temp.event_id() and day is null), 1, 'The part without a day stays');

select * from finish();

rollback;
