-- pgTAP tests for a day of a con that runs into the night (migration let_a_con_day_run_into_the_night): it may close
-- before 6:00 the morning after and no later, its blocks run on until it closes, and until then it is the day that is
-- on. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(12);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('e9700000-0000-4000-8000-000000000001', 'pgtap-night-1@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values ('79700000000000001', 'e9700000-0000-4000-8000-000000000001', 'Name Surname', 'night_planner', 'event_manager');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-night-con', 'con', 'published', 'Con in de nacht', '2027-12-11 10:00+01', '2027-12-12 17:00+01', 'Utrecht');

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-night-con';
$$;

create function pg_temp.day_id(con_day date)
returns bigint
language sql
security definer
as $$
	select id from public.con_edition_days where event_id = pg_temp.event_id() and day = con_day;
$$;

select throws_ok(
	$$ insert into public.con_edition_days (event_id, day, opens_at, closes_at) values (pg_temp.event_id(), '2027-12-11', '18:00', '08:00') $$,
	'23514',
	null,
	'A day that closes at 8:00 the morning after is refused'
);

select throws_ok(
	$$ insert into public.con_edition_days (event_id, day, opens_at, closes_at) values (pg_temp.event_id(), '2027-12-11', '10:00', '10:00') $$,
	'23514',
	null,
	'A day that closes when it opens is refused'
);

select lives_ok(
	$$ insert into public.con_edition_days (event_id, day, opens_at, closes_at) values (pg_temp.event_id(), '2027-12-11', '10:00', '01:00'), (pg_temp.event_id(), '2027-12-12', '10:00', '17:00') $$,
	'A day may close at 1:00 the morning after'
);

select is(
	(select private.con_day_closes_at(con_day) from public.con_edition_days as con_day where id = pg_temp.day_id('2027-12-11')),
	'2027-12-12 01:00+01'::timestamptz,
	'It closes on the next day'
);

select is(
	(select private.con_day_closes_at(con_day) from public.con_edition_days as con_day where id = pg_temp.day_id('2027-12-12')),
	'2027-12-12 17:00+01'::timestamptz,
	'A day that closes in the afternoon closes on the day itself'
);

select is(private.con_day_at(pg_temp.event_id(), '2027-12-11 20:00+01'), pg_temp.day_id('2027-12-11'), 'In the evening the day itself is on');
select is(private.con_day_at(pg_temp.event_id(), '2027-12-12 00:30+01'), pg_temp.day_id('2027-12-11'), 'After midnight the day before is still on');
select is(private.con_day_at(pg_temp.event_id(), '2027-12-12 01:00+01'), pg_temp.day_id('2027-12-12'), 'Once it has closed, the next day is on');
select is(private.con_day_at(pg_temp.event_id(), '2027-12-13 00:30+01'), null, 'A day that closed in the afternoon is not on after midnight');

select set_config('request.jwt.claims', '{"sub": "e9700000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
set local role authenticated;

select is(public.generate_blocks(pg_temp.day_id('2027-12-11')), 8, '10:00 to 1:00 in blocks of 2 hours makes eight blocks');

select is(
	(select max(ends_at) from public.blocks where day_id = pg_temp.day_id('2027-12-11')),
	'2027-12-12 01:00+01'::timestamptz,
	'The last block ends when the day closes'
);

select is(public.generate_blocks(pg_temp.day_id('2027-12-12')), 4, '10:00 to 17:00 still makes four blocks');

select * from finish();

rollback;
