-- pgTAP tests for changing a con people are in (migration keep_the_roster_when_a_con_changes): a day on which someone
-- stands or a card was scanned stays, and so does who fills the roster once someone stands in it; an empty day goes, and
-- a con that is deleted takes everything along. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(10);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('eaf00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-keep-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000070001', 'eaf00000-0000-4000-8000-000000000001', 'Name Surname 1', 'keep_manager', 'event_manager'),
	('79900000000070002', 'eaf00000-0000-4000-8000-000000000002', 'Name Surname 2', 'keep_staff', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select 'pgtap-keep', 'con', 'published', 'Con met drie dagen', now() + interval '20 days', now() + interval '22 days', 'Utrecht', id
from public.members
where discord_handle = 'keep_manager';

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-keep';
$$;

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select pg_temp.event_id(), (now() at time zone 'Europe/Amsterdam')::date + 20 + day_offset, '10:00', '18:00'
from generate_series(0, 2) as day_offset;

create function pg_temp.day_id(number integer)
returns bigint
language sql
security definer
as $$
	select id from public.con_edition_days where event_id = pg_temp.event_id() order by day offset number - 1 limit 1;
$$;

insert into public.blocks (day_id, starts_at, ends_at)
select pg_temp.day_id(number), now() + make_interval(days => 19 + number), now() + make_interval(days => 19 + number, hours => 2)
from generate_series(1, 3) as number;

insert into public.staff (event_id, member_id)
select pg_temp.event_id(), id from public.members where discord_handle = 'keep_staff';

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

-- Nobody stands anywhere yet: the event team may still choose who fills the roster.

select pg_temp.sign_in('keep_manager');
select lives_ok($call$ update public.con_editions set team_fills_roster = true where event_id = pg_temp.event_id() $call$, 'An empty roster can get another way to fill it');
select is((select team_fills_roster from public.con_editions where event_id = pg_temp.event_id()), true, 'And has it');

-- Someone stands on the first day, and a card was scanned on the second.

reset role;
insert into public.roster_entries (block_id, staff_id)
select block.id, staff.id
from public.blocks as block
cross join public.staff
where block.day_id = pg_temp.day_id(1) and staff.event_id = pg_temp.event_id();

insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
select pg_temp.event_id(), pg_temp.day_id(2), visitor.id, scanner.id, true
from public.members as visitor
cross join public.members as scanner
where visitor.discord_handle = 'keep_staff' and scanner.discord_handle = 'keep_manager';

select pg_temp.sign_in('keep_manager');
select throws_ok(
	$call$ delete from public.con_edition_days where id = pg_temp.day_id(1) $call$,
	'23514', 'con_edition_days: people stand in this day''s blocks', 'A day someone stands on stays'
);
select throws_ok(
	$call$ delete from public.con_edition_days where id = pg_temp.day_id(2) $call$,
	'23514', 'con_edition_days: cards were scanned on this day', 'A day cards were scanned on stays'
);
select throws_ok(
	$call$ update public.con_editions set team_fills_roster = false where event_id = pg_temp.event_id() $call$,
	'23514', 'con_editions: people stand in the roster', 'Who fills the roster stays once someone stands in it'
);
select lives_ok($call$ update public.con_editions set min_per_block = 2, stand = 'F12' where event_id = pg_temp.event_id() $call$, 'The rest of the con still changes');
select lives_ok($call$ delete from public.con_edition_days where id = pg_temp.day_id(3) $call$, 'A day without anyone goes');

reset role;
select is((select count(*)::integer from public.con_edition_days where event_id = pg_temp.event_id()), 2, 'Only that day went');

-- A con that is deleted as a whole takes its days, its roster and its scans along.

create temporary table kept_con as select pg_temp.event_id() as id;

select pg_temp.sign_in('keep_manager');
select lives_ok($call$ select public.delete_event(pg_temp.event_id()) $call$, 'The con itself can be deleted');
reset role;
select is((select count(*)::integer from public.con_edition_days where event_id = (select id from kept_con)), 0, 'With its days');

select * from finish();
rollback;
