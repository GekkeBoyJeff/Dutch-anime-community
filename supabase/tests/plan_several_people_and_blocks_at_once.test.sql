-- pgTAP tests for planning several people and asking out of several blocks at once (migration
-- plan_several_people_and_blocks_at_once): the most per block counts for everyone together, who cannot come is refused,
-- one request is made per stretch of blocks with one notification, the event team answers with a line of its own, and
-- who asked takes the request back. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(22);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9b00000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-several-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79900000000020001', 'e9b00000-0000-4000-8000-000000000001', 'Name Surname 1', 'several_manager', 'event_manager'),
	('79900000000020002', 'e9b00000-0000-4000-8000-000000000002', 'Name Surname 2', 'several_first', 'member'),
	('79900000000020003', 'e9b00000-0000-4000-8000-000000000003', 'Name Surname 3', 'several_second', 'member'),
	('79900000000020004', 'e9b00000-0000-4000-8000-000000000004', 'Name Surname 4', 'several_third', 'member');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select 'pgtap-several', 'con', 'published', 'Con met gaten', now() + interval '20 days', now() + interval '21 days', 'Utrecht', id
from public.members
where discord_handle = 'several_manager';

create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-several';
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
select pg_temp.event_id(), id from public.members where discord_handle in ('several_first', 'several_second', 'several_third');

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

insert into public.staff_days (staff_id, day_id, can_come)
select pg_temp.staff_id('several_third'), day_id, false from public.blocks where id = pg_temp.block_id(2, 1);

-- Several people in one block.

select pg_temp.sign_in('several_first');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 1), pg_temp.staff_id('several_first')),
	'42501',
	null,
	'Someone on the staff plans nobody'
);

select pg_temp.sign_in('several_manager');
select lives_ok(
	format('select public.assign_to_block(%s, array[%s, %s, %s])', pg_temp.block_id(1, 1), pg_temp.staff_id('several_first'), pg_temp.staff_id('several_second'), pg_temp.staff_id('nobody')),
	'The event team puts three in a block at once'
);
select is(pg_temp.notification_count('several_first', 'ingepland') + pg_temp.notification_count('several_second', 'ingepland'), 2, 'Each with an account is told');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 1), pg_temp.staff_id('several_third')),
	'23514',
	'assign_to_block: the block is full',
	'A fourth does not fit'
);
select lives_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 1), pg_temp.staff_id('several_first')),
	'Who stands there already takes no place more'
);
select is(pg_temp.notification_count('several_first', 'ingepland'), 1, 'And is not told again');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s, %s])', pg_temp.block_id(2, 1), pg_temp.staff_id('several_first'), pg_temp.staff_id('several_third')),
	'23514',
	'assign_to_block: someone cannot come that day',
	'With one who cannot come nobody is planned'
);
select throws_ok(format('select public.assign_to_block(%s, array[]::bigint[])', pg_temp.block_id(1, 1)), 'P0002', null, 'An empty list is refused');

select public.assign_to_block(block_id, array[pg_temp.staff_id('several_first')])
from unnest(array[pg_temp.block_id(1, 2), pg_temp.block_id(1, 4), pg_temp.block_id(2, 1)]) as planned (block_id);

-- Out of several blocks: the first two and the last of one day, and one of the next.

select pg_temp.sign_in('several_first');
select is(
	public.request_withdrawal(array[pg_temp.block_id(1, 1), pg_temp.block_id(1, 2), pg_temp.block_id(1, 4), pg_temp.block_id(2, 1)], 'Mijn trein gaat eerder.'),
	3,
	'Blocks over two days make one request per stretch'
);
select is(
	(select string_agg(to_char(starts_at at time zone 'Europe/Amsterdam', 'HH24:MI') || '-' || to_char(ends_at at time zone 'Europe/Amsterdam', 'HH24:MI'), ', ' order by starts_at) from public.roster_withdrawals),
	'10:00-14:00, 16:00-18:00, 10:00-12:00',
	'The block between them is not in a request'
);
select is(pg_temp.notification_count('several_manager', 'kan toch niet'), 1, 'The event manager hears it once');
select throws_ok(
	format('select public.request_withdrawal(array[%s], null)', pg_temp.block_id(1, 2)),
	'23514',
	'request_withdrawal: you asked out of this block already',
	'The same block is not asked twice'
);
select throws_ok(
	format('select public.request_withdrawal(array[%s], null)', pg_temp.block_id(1, 3)),
	'23514',
	'request_withdrawal: pick your own blocks of one con',
	'A request is only for your own blocks'
);

-- Taking a request back.

select is(
	pg_temp.rows_changed($change$ delete from public.roster_withdrawals where starts_at = (select starts_at from public.blocks where id = pg_temp.block_id(2, 1)) $change$),
	1,
	'Who asked takes the request back'
);
select pg_temp.sign_in('several_second');
select is(
	pg_temp.rows_changed($change$ delete from public.roster_withdrawals $change$),
	0,
	'Nobody else does'
);

-- The event team answers with a line of its own.

select pg_temp.sign_in('several_manager');
select is((select count(*)::integer from public.roster_withdrawals), 2, 'The event team reads the two that are left');
select lives_ok(
	format('select public.decide_withdrawal(%s, false, %L)', (select id from public.roster_withdrawals order by starts_at limit 1), ' Kun je tot 13:00 blijven? '),
	'No, with a line'
);
select lives_ok(
	format('select public.decide_withdrawal(%s, true)', (select id from public.roster_withdrawals order by starts_at desc limit 1)),
	'Yes, without one'
);

select pg_temp.sign_in('several_first');
select is((select answer from public.roster_withdrawals where status = 'kept'), 'Kun je tot 13:00 blijven?', 'The line stands with the request');
select is((select count(*)::integer from public.notifications where body like '%“Kun je tot 13:00 blijven?”'), 1, 'And in the notification');
select is(
	(select count(*)::integer from public.roster_entries where staff_id = pg_temp.staff_id('several_first')),
	3,
	'Only the block of the yes is gone'
);
select is(
	pg_temp.rows_changed($change$ delete from public.roster_withdrawals where status = 'kept' $change$),
	1,
	'An answer that is read can go too'
);

select * from finish();

rollback;
