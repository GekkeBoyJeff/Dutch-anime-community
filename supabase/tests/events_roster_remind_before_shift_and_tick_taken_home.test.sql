-- pgTAP tests for migration remind_before_shift_and_tick_taken_home: the push 30 minutes before a shift (once per
-- shift, with the whole shift and who stands there too, not for a shift further away or one that started, not for a
-- con in concept) and "Mee naar huis" (only who brings a thing ticks it). Everything runs in one transaction that is
-- rolled back at the end.

begin;
\ir test_people.psql

select plan(12);

-- ---------------------------------------------------------------------------------------------------
-- Test people and cons, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('sr_soon', 'stand_staff');
select pg_temp.make_member('sr_with', 'stand_staff', name => 'Mika With');
select pg_temp.make_member('sr_later', 'stand_staff');
select pg_temp.make_member('sr_started', 'stand_staff');
select pg_temp.make_member('sr_concept', 'stand_staff');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-shift-con', 'con', 'published', 'Con vandaag', now() - interval '1 hour', now() + interval '8 hours', 'Jaarbeurs Utrecht'),
	('pgtap-shift-concept', 'con', 'concept', 'Con in concept', now() - interval '1 hour', now() + interval '8 hours', 'Jaarbeurs Utrecht');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date, '10:00', '18:00'
from public.events
where slug in ('pgtap-shift-con', 'pgtap-shift-concept');

-- Four blocks on the published con: one that started 10 minutes ago, one in 20 minutes, the one straight after it,
-- and one in 3 hours. The concept con has one block in 20 minutes.
insert into public.blocks (day_id, starts_at, ends_at)
select day.id, seeded.starts_at, seeded.ends_at
from (
	values
		('pgtap-shift-con', now() - interval '10 minutes', now() + interval '110 minutes'),
		('pgtap-shift-con', now() + interval '20 minutes', now() + interval '140 minutes'),
		('pgtap-shift-con', now() + interval '140 minutes', now() + interval '260 minutes'),
		('pgtap-shift-con', now() + interval '3 hours', now() + interval '5 hours'),
		('pgtap-shift-concept', now() + interval '20 minutes', now() + interval '140 minutes')
) as seeded (slug, starts_at, ends_at)
join public.events as event on event.slug = seeded.slug
join public.con_edition_days as day on day.event_id = event.id;

insert into public.staff (event_id, member_id, name)
select event.id, member.id, seeded.name
from (
	values
		('pgtap-shift-con', 'sr_soon', null),
		('pgtap-shift-con', 'sr_with', null),
		('pgtap-shift-con', 'sr_later', null),
		('pgtap-shift-con', 'sr_started', null),
		('pgtap-shift-con', null, 'Lotte Zonder Account'),
		('pgtap-shift-concept', 'sr_concept', null)
) as seeded (slug, handle, name)
join public.events as event on event.slug = seeded.slug
left join public.members as member on member.discord_handle = seeded.handle;

-- The id of a staff row: a member by handle, or someone without an account by name.
create function pg_temp.staff_id(event_slug text, who text)
returns bigint
language sql
as $$
	select staff.id
	from public.staff
	join public.events as event on event.id = staff.event_id and event.slug = event_slug
	left join public.members as member on member.id = staff.member_id
	where member.discord_handle = who or staff.name = who;
$$;

-- The id of the nth block (1, 2, …) of a con, in time order.
create function pg_temp.block_id(event_slug text, number integer)
returns bigint
language sql
as $$
	select block.id
	from public.blocks as block
	join public.con_edition_days as day on day.id = block.day_id
	join public.events as event on event.id = day.event_id and event.slug = event_slug
	order by block.starts_at
	offset number - 1
	limit 1;
$$;

-- Who stands where. sr_soon has blocks 2 and 3 (one shift) with sr_with and Lotte in block 2; sr_started's shift
-- began 10 minutes ago; sr_later stands only in 3 hours.
insert into public.roster_entries (block_id, staff_id, created_at)
values
	(pg_temp.block_id('pgtap-shift-con', 1), pg_temp.staff_id('pgtap-shift-con', 'sr_started'), now() - interval '3 minutes'),
	(pg_temp.block_id('pgtap-shift-con', 2), pg_temp.staff_id('pgtap-shift-con', 'sr_soon'), now() - interval '3 minutes'),
	(pg_temp.block_id('pgtap-shift-con', 2), pg_temp.staff_id('pgtap-shift-con', 'sr_with'), now() - interval '2 minutes'),
	(pg_temp.block_id('pgtap-shift-con', 2), pg_temp.staff_id('pgtap-shift-con', 'Lotte Zonder Account'), now() - interval '1 minute'),
	(pg_temp.block_id('pgtap-shift-con', 3), pg_temp.staff_id('pgtap-shift-con', 'sr_soon'), now() - interval '3 minutes'),
	(pg_temp.block_id('pgtap-shift-con', 4), pg_temp.staff_id('pgtap-shift-con', 'sr_later'), now() - interval '3 minutes'),
	(pg_temp.block_id('pgtap-shift-concept', 1), pg_temp.staff_id('pgtap-shift-concept', 'sr_concept'), now() - interval '3 minutes');

-- How many shift pushes a test person got.
create function pg_temp.reminders_of(handle text)
returns integer
language sql
as $$
	select count(*)::integer
	from public.notifications
	join public.members as member on member.id = notifications.member_id
	where member.discord_handle = handle and notifications.kind = 'reminders';
$$;

-- "9:40", in Dutch time, the hour without a leading zero.
create function pg_temp.dutch_time(moment timestamptz)
returns text
language sql
as $$
	select to_char(moment at time zone 'Europe/Amsterdam', 'FMHH24:MI');
$$;

-- How many rows a statement changed, to see what RLS let through.
create function pg_temp.rows_changed(statement text)
returns integer
language plpgsql
as $$
declare
	changed integer;
begin
	execute statement;
	get diagnostics changed = row_count;
	return changed;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- The push before a shift
-- ---------------------------------------------------------------------------------------------------

select private.send_shift_reminders();

select is(pg_temp.reminders_of('sr_soon'), 1, 'a shift in 20 minutes gets a push');
select is(
	(select title from public.notifications join public.members on members.id = notifications.member_id where discord_handle = 'sr_soon' and kind = 'reminders'),
	'Over 20 minuten aan de stand',
	'the push says how many minutes are left'
);
select is(
	(select body from public.notifications join public.members on members.id = notifications.member_id where discord_handle = 'sr_soon' and kind = 'reminders'),
	'Con vandaag · ' || pg_temp.dutch_time(now() + interval '20 minutes') || ' – ' || pg_temp.dutch_time(now() + interval '260 minutes')
		|| ' met Mika en Lotte',
	'the push gives the whole shift of two blocks and who else stands in its first block'
);
select is(pg_temp.reminders_of('sr_with'), 1, 'everyone in the block gets their own push');
select is(pg_temp.reminders_of('sr_later'), 0, 'a shift in 3 hours gets no push yet');
select is(pg_temp.reminders_of('sr_started'), 0, 'a shift that started gets no push');
select is(pg_temp.reminders_of('sr_concept'), 0, 'a con in concept sends no push');

select private.send_shift_reminders();
select is(pg_temp.reminders_of('sr_soon'), 1, 'the next run does not push the same shift again');

select ok(
	not has_function_privilege('authenticated', 'private.send_shift_reminders()', 'execute')
		and not has_function_privilege('anon', 'private.send_shift_reminders()', 'execute'),
	'the browser cannot send the pushes'
);


-- ---------------------------------------------------------------------------------------------------
-- Mee naar huis
-- ---------------------------------------------------------------------------------------------------

insert into public.packing_list (event_id, name, staff_id)
values
	((select id from public.events where slug = 'pgtap-shift-con'), 'Verlengsnoer', pg_temp.staff_id('pgtap-shift-con', 'sr_soon')),
	((select id from public.events where slug = 'pgtap-shift-con'), 'Banner', pg_temp.staff_id('pgtap-shift-con', 'sr_with'));

select pg_temp.sign_in('sr_soon');
select is(
	pg_temp.rows_changed('update public.packing_list set is_taken_home = true'),
	1,
	'who brought a thing ticks only their own things as taken home'
);
select throws_ok(
	'update public.packing_list set name = ''Gehackt''',
	'42501',
	null,
	'ticking home does not open the other columns'
);
select pg_temp.sign_out();

select is(
	(select array_agg(name order by name) from public.packing_list where is_taken_home),
	array['Verlengsnoer'],
	'only the own thing is ticked'
);

select * from finish();
rollback;
