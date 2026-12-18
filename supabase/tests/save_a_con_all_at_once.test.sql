-- pgTAP tests for saving a con in one go (migration save_a_con_all_at_once): a new con goes out with its days, blocks,
-- staff, programme and packing list; a change keeps what it does not name; a refusal leaves everything as it was; and
-- only the event team saves. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(23);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ebf00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-save-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000080001', 'ebf00000-0000-4000-8000-000000000001', 'Name Surname 1', 'save_manager', 'event_manager'),
	('79900000000080002', 'ebf00000-0000-4000-8000-000000000002', 'Name Surname 2', 'save_staff', 'member'),
	('79900000000080003', 'ebf00000-0000-4000-8000-000000000003', 'Name Surname 3', 'save_visitor', 'member');

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

insert into public.events (slug, kind, status, name, created_by)
values ('pgtap-save', 'con', 'concept', 'Nieuwe editie', pg_temp.member_id('save_manager'));

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-save';
$$;

create function pg_temp.day(number integer)
returns date
language sql
as $$
	select (now() at time zone 'Europe/Amsterdam')::date + 30 + number;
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

-- A new con goes out: two days, a member and someone without an account, a part, and what the member brought last time.

select pg_temp.sign_in('save_manager');
select lives_ok(
	$call$ select public.save_con(pg_temp.event_id(), 'concept', jsonb_build_object(
		'event', jsonb_build_object(
			'status', 'published', 'name', 'Con in één keer', 'place', 'Utrecht',
			'starts_at', (pg_temp.day(1) + time '10:00') at time zone 'Europe/Amsterdam',
			'ends_at', (pg_temp.day(2) + time '18:00') at time zone 'Europe/Amsterdam'
		),
		'settings', '{"block_minutes": 120, "min_per_block": 1, "max_per_block": 3, "stand": "F12"}'::jsonb,
		'address', 'Straatnaam 1',
		'days', jsonb_build_array(
			jsonb_build_object('day', pg_temp.day(1), 'opens_at', '10:00', 'closes_at', '18:00'),
			jsonb_build_object('day', pg_temp.day(2), 'opens_at', '10:00', 'closes_at', '18:00')
		),
		'added_staff', jsonb_build_array(
			jsonb_build_object('member_id', pg_temp.member_id('save_staff'), 'name', null),
			'{"member_id": null, "name": "Iemand zonder account"}'::jsonb
		),
		'added_parts', jsonb_build_array(jsonb_build_object(
			'day', pg_temp.day(1), 'starts_at', '13:00', 'duration_minutes', 60, 'title', 'Quiz', 'is_staff_only', false
		)),
		'packing', jsonb_build_array(jsonb_build_object('name', 'De banner', 'member_id', pg_temp.member_id('save_staff')))
	)) $call$,
	'The event team saves a new con in one go'
);

reset role;
select is((select status || ' ' || name from public.events where id = pg_temp.event_id()), 'published Con in één keer', 'The con is out, under its name');
select is((select stand from public.con_editions where event_id = pg_temp.event_id()), 'F12', 'With its settings');
select is((
	select count(*)::integer from public.blocks join public.con_edition_days as con_day on con_day.id = blocks.day_id
	where con_day.event_id = pg_temp.event_id()
), 8, 'Both days have their blocks');
select is((select count(*)::integer from public.staff where event_id = pg_temp.event_id()), 2, 'Both people are on the staff');
select is((select name from public.packing_list where event_id = pg_temp.event_id()), 'De banner', 'Who is on the staff again brings the same');
select is((
	select count(*)::integer from public.notifications
	where event_id = pg_temp.event_id() and member_id = pg_temp.member_id('save_staff') and kind = 'events'
), 1, 'The staff hears of it once');

-- Someone signs up, and stands in the first block.

insert into public.signups (event_id, member_id, status) values (pg_temp.event_id(), pg_temp.member_id('save_visitor'), 'signed_up');
insert into public.roster_entries (block_id, staff_id)
select block.id, staff.id
from public.blocks as block
join public.con_edition_days as con_day on con_day.id = block.day_id and con_day.day = pg_temp.day(1)
join public.staff on staff.event_id = con_day.event_id and staff.member_id is not null
where con_day.event_id = pg_temp.event_id()
order by block.starts_at
limit 1;

create function pg_temp.told()
returns integer
language sql
security definer
as $$
	select count(*)::integer from public.notifications where member_id = pg_temp.member_id('save_visitor') and title like '% is veranderd';
$$;

-- What a change does not name stays, and what moves keeps its row.

create temporary table quiz as select id from public.programme_items where event_id = pg_temp.event_id();
grant select on quiz to authenticated;

select pg_temp.sign_in('save_manager');
select lives_ok(
	$call$ select public.save_con(pg_temp.event_id(), 'published', jsonb_build_object(
		'settings', '{"stand": "C7"}'::jsonb,
		'changed_parts', jsonb_build_array(jsonb_build_object(
			'id', (select id from quiz), 'day', pg_temp.day(3), 'starts_at', '15:00', 'duration_minutes', 30, 'title', 'Quiz', 'is_staff_only', false
		)),
		'days', jsonb_build_array(jsonb_build_object('day', pg_temp.day(3), 'opens_at', '10:00', 'closes_at', '14:00')),
		'removed_days', jsonb_build_array(pg_temp.day(2))
	)) $call$,
	'An empty day makes room for another'
);

reset role;
select is((select stand || ' ' || max_per_block from public.con_editions where event_id = pg_temp.event_id()), 'C7 3', 'Only the stand changed');
select results_eq(
	$call$ select day from public.con_edition_days where event_id = pg_temp.event_id() order by day $call$,
	$call$ values (pg_temp.day(1)), (pg_temp.day(3)) $call$,
	'The con has its new day'
);
select is((select day from public.programme_items where id = (select id from quiz)), pg_temp.day(3), 'The part moved along in its own row');
select is((select count(*)::integer from public.staff where event_id = pg_temp.event_id()), 2, 'The staff stayed');
select is((select count(*)::integer from public.roster_entries as entry join public.staff on staff.id = entry.staff_id where staff.event_id = pg_temp.event_id()), 1, 'And so did who stands there');
select is(pg_temp.told(), 0, 'Whoever signed up hears nothing while the date and the place are the same');

-- Other hours for the day someone stands on are refused, with everything that was saved beside them.

select pg_temp.sign_in('save_manager');
select throws_ok(
	$call$ select public.save_con(pg_temp.event_id(), 'published', jsonb_build_object(
		'event', '{"place": "Den Haag"}'::jsonb,
		'settings', '{"stand": "A1"}'::jsonb,
		'days', jsonb_build_array(jsonb_build_object('day', pg_temp.day(1), 'opens_at', '09:00', 'closes_at', '18:00'))
	)) $call$,
	'23514', 'generate_blocks: people stand in this day''s blocks', 'The hours of a day someone stands on stay'
);
reset role;
select is((select stand from public.con_editions where event_id = pg_temp.event_id()), 'C7', 'A refusal leaves the settings');
select is((select opens_at from public.con_edition_days where event_id = pg_temp.event_id() and day = pg_temp.day(1)), '10:00'::time, 'And the hours');
select is(pg_temp.told(), 0, 'And nobody hears of a place that did not change');

-- The address goes, the place changes, and whoever signed up hears it.

select pg_temp.sign_in('save_manager');
select lives_ok(
	$call$ select public.save_con(pg_temp.event_id(), 'published', '{"event": {"place": "Den Haag"}, "address": null}') $call$,
	'The place changes by itself'
);
reset role;
select is((select count(*)::integer from public.event_addresses where event_id = pg_temp.event_id()), 0, 'The address is gone');
select is(pg_temp.told(), 1, 'Whoever signed up hears of the other place');

-- A draft that a colleague published meanwhile is not saved over it, and nobody but the event team saves.

select pg_temp.sign_in('save_manager');
select throws_ok(
	$call$ select public.save_con(pg_temp.event_id(), 'concept', '{"event": {"status": "concept"}}') $call$,
	'23514', 'save_con: someone published this con meanwhile', 'A con that went out meanwhile is not a draft again'
);
select pg_temp.sign_in('save_staff');
select throws_ok(
	$call$ select public.save_con(pg_temp.event_id(), 'published', '{"settings": {"stand": "B2"}}') $call$,
	'P0002', 'save_con: no such con', 'The staff itself may not save it'
);

select * from finish();
rollback;
