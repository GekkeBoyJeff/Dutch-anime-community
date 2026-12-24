-- pgTAP tests for the roster of a con: who fills it, planning people and asking out, filling a gap, "Ik ben later", a
-- part of the programme that moves, who takes what home at night, and the push before a shift.

begin;
\ir test_people.psql

select plan(168);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers, made as the database owner
-- ---------------------------------------------------------------------------------------------------

-- The manager runs the cons; first, second and third are on the staff of the con make_con() makes.
select pg_temp.make_member('manager', 'event_manager');
select pg_temp.make_member('first');
select pg_temp.make_member('second');
select pg_temp.make_member('third');

-- The con of a group is pgtap-con unless a slug is given. These read as the owner, whoever is signed in.
create function pg_temp.event_id(event_slug text default 'pgtap-con')
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = event_slug;
$$;

-- The nth day of a con, and the nth block of that day, in time order.
create function pg_temp.day_id(number integer, event_slug text default 'pgtap-con')
returns bigint
language sql
security definer
as $$
	select id from public.con_edition_days where event_id = pg_temp.event_id(event_slug) order by day offset number - 1 limit 1;
$$;

create function pg_temp.block_id(day_number integer, number integer, event_slug text default 'pgtap-con')
returns bigint
language sql
security definer
as $$
	select id from public.blocks where day_id = pg_temp.day_id(day_number, event_slug) order by starts_at offset number - 1 limit 1;
$$;

-- Someone's row on the staff of a con; 'nobody' finds the one without an account.
create function pg_temp.staff_id(handle text, event_slug text default 'pgtap-con')
returns bigint
language sql
security definer
as $$
	select staff.id
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.event_id = pg_temp.event_id(event_slug) and coalesce(member.discord_handle, 'nobody') = handle;
$$;

-- How many rows a change touches for who is signed in: RLS leaves the others out without an error.
create function pg_temp.rows_changed(statement text)
returns integer
language plpgsql
as $$
declare
	touched integer;
begin
	execute statement;
	get diagnostics touched = row_count;
	return touched;
end;
$$;

-- The con most groups start with. Each group gives it a name of its own, because its checks read that name back in the
-- notifications. It is published, in 20 days (or as many as given), with two days from 10:00 to 18:00 in blocks of two
-- hours. Signing up is over, so the roster is fixed; three fit in a block. first, second and third are on its staff,
-- and someone without an account.
create function pg_temp.make_con(con_name text, days_away integer default 20)
returns void
language plpgsql
as $$
begin
	insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
	values (
		'pgtap-con', 'con', 'published', con_name, now() + days_away * interval '1 day',
		now() + (days_away + 1) * interval '1 day', 'Utrecht', pg_temp.member_id('manager')
	);

	insert into public.con_edition_days (event_id, day, opens_at, closes_at)
	select pg_temp.event_id(), (now() at time zone 'Europe/Amsterdam')::date + days_away + day_offset, '10:00', '18:00'
	from generate_series(0, 1) as day_offset;

	insert into public.blocks (day_id, starts_at, ends_at)
	select con_day.id,
		(con_day.day + time '10:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam',
		(con_day.day + time '12:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam'
	from public.con_edition_days as con_day
	cross join generate_series(0, 3) as number
	where con_day.event_id = pg_temp.event_id();

	update public.con_editions set signup_closes_at = now() - interval '1 day', max_per_block = 3, min_per_block = 1
	where event_id = pg_temp.event_id();

	insert into public.staff (event_id, member_id)
	select pg_temp.event_id(), id from public.members where discord_handle in ('first', 'second', 'third');

	insert into public.staff (event_id, name) values (pg_temp.event_id(), 'Iemand zonder account');
end;
$$;

savepoint shared_setup;

-- ===================================================================================================
-- The event team fills the roster: the staff passes on when they can and ticks no blocks, nobody but the event team
-- sees who stands where until the roster is sent, sending tells everyone their blocks once, and a reminder reaches only
-- who the event team names. Two cons of its own in 20 days, from 10:00 to 16:00: pgtap-con the event team deals out,
-- pgtap-chosen whose staff chooses. third is on the staff of neither.
-- ===================================================================================================

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
select slug, 'con', 'published', name, now() + interval '20 days', now() + interval '21 days', 'Utrecht',
	(select id from public.members where discord_handle = 'manager')
from (values ('pgtap-con', 'Con op indeling'), ('pgtap-chosen', 'Con op eigen keuze')) as con (slug, name);

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() at time zone 'Europe/Amsterdam')::date + 20 + day_offset, '10:00', '16:00'
from public.events
cross join generate_series(0, 1) as day_offset
where slug in ('pgtap-con', 'pgtap-chosen');

insert into public.blocks (day_id, starts_at, ends_at)
select con_day.id,
	(con_day.day + time '10:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam',
	(con_day.day + time '12:00' + number * interval '2 hours') at time zone 'Europe/Amsterdam'
from public.con_edition_days as con_day
cross join generate_series(0, 2) as number
where con_day.event_id in (pg_temp.event_id(), pg_temp.event_id('pgtap-chosen'));

update public.con_editions
set team_fills_roster = (event_id = pg_temp.event_id()), signup_closes_at = now() + interval '5 days'
where event_id in (pg_temp.event_id(), pg_temp.event_id('pgtap-chosen'));

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug in ('pgtap-con', 'pgtap-chosen') and member.discord_handle in ('first', 'second');

insert into public.staff (event_id, name) values (pg_temp.event_id(), 'Iemand zonder account');

create function pg_temp.all_staff(event_slug text default 'pgtap-con')
returns bigint[]
language sql
security definer
as $$
	select array_agg(id) from public.staff where event_id = pg_temp.event_id(event_slug);
$$;

create function pg_temp.notifications_titled(handle text, title_part text)
returns text
language sql
security definer
as $$
	select string_agg(notification.title || ': ' || notification.body, ' | ')
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title like '%' || title_part || '%';
$$;

select is(pg_temp.notifications_titled('first', 'staff van Con op indeling'), 'Je staat in de staff van Con op indeling: Geef door wanneer je kunt.', 'Who is on the staff of a dealt out roster is asked when they can');

-- The staff passes on when they can.

select pg_temp.sign_in('first');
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
	(select string_agg(can_come || ' ' || coalesce(available_from::text, '-'), ', ' order by day_id) from public.staff_days where staff_id = pg_temp.staff_id('first')),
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

select pg_temp.sign_in('second');
select is((select count(*)::integer from public.staff_availability), 0, 'Another on the staff does not read that line');
select is((select count(*)::integer from public.staff_days where staff_id = pg_temp.staff_id('first')), 2, 'But does read who can come');

select pg_temp.sign_in('third');
select throws_ok(
	format($call$ select public.pass_availability(%s, '[]', null) $call$, pg_temp.event_id()),
	'42501',
	null,
	'Someone who is not on the staff passes nothing on'
);
select throws_ok(format('select public.send_roster(%s)', pg_temp.event_id()), '42501', null, 'A member sends no roster');
select throws_ok(format('select public.remind_staff(%s, %L)', pg_temp.event_id(), pg_temp.all_staff()), '42501', null, 'A member reminds nobody');

-- The event team reminds, deals out and sends.

select pg_temp.sign_in('manager');
select is(public.remind_staff(pg_temp.event_id(), array[pg_temp.staff_id('second'), pg_temp.staff_id('second', 'pgtap-chosen')]), 1, 'Only who is named on this con is reminded');
select is(pg_temp.notifications_titled('first', 'Geef door'), null, 'Who is not named is left alone');
select isnt(pg_temp.notifications_titled('second', 'Geef door'), null, 'Who is gets the reminder');

select lives_ok(
	format('select public.assign_to_block(%s, array[%s, %s])', pg_temp.block_id(1, 2), pg_temp.staff_id('first'), pg_temp.staff_id('second')),
	'The event team puts two in a block'
);
select lives_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 3), pg_temp.staff_id('first')),
	'And one of them in the next'
);
select is(pg_temp.notifications_titled('first', 'ingepland'), null, 'Nobody is told while the roster is dealt out');
select is((select count(*)::integer from public.roster_entries where staff_id in (pg_temp.staff_id('first'), pg_temp.staff_id('second'))), 3, 'The event team reads the roster');

select pg_temp.sign_in('first');
select is((select count(*)::integer from public.roster_entries), 0, 'The staff does not, not even its own blocks');
select is((select count(*)::integer from public.staff_days where staff_id = pg_temp.staff_id('second')), 0, 'Nor does a day tell that someone is planned');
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

select pg_temp.sign_in('manager');
select is(
	pg_temp.rows_changed($change$ delete from public.roster_entries where block_id = pg_temp.block_id(1, 2) and staff_id = pg_temp.staff_id('second') $change$),
	1,
	'The event team takes someone out again before sending'
);
select is(public.send_roster(pg_temp.event_id()), 2, 'Sending tells everyone with an account');
select is(public.roster_phase(pg_temp.event_id()), 'fixed', 'After that the roster is fixed');
select ok(pg_temp.notifications_titled('first', 'Je blokken voor Con op indeling') like '% 12:00 – 16:00', 'Two blocks after each other are told as one stretch');
select is(pg_temp.notifications_titled('second', 'Het rooster van Con op indeling'), 'Het rooster van Con op indeling is er: Je bent deze keer niet ingedeeld.', 'Who has no block hears that too');
select throws_ok(format('select public.send_roster(%s)', pg_temp.event_id()), '23514', null, 'It is not sent twice');
select is(
	pg_temp.rows_changed($change$ delete from public.roster_entries where staff_id = pg_temp.staff_id('first') $change$),
	0,
	'Once it is sent nobody is taken out without a word'
);

select pg_temp.sign_in('first');
select is((select count(*)::integer from public.roster_entries where staff_id = pg_temp.staff_id('first')), 2, 'Now the staff reads its blocks');

-- The staff of the other con chooses. One of them passed on a part of a day before the con went back to choosing.

select public.choose_blocks(pg_temp.day_id(1, 'pgtap-chosen'), true, array[pg_temp.block_id(1, 1, 'pgtap-chosen')]);
select pg_temp.sign_in('manager');
select is(public.remind_staff(pg_temp.event_id('pgtap-chosen'), array[pg_temp.staff_id('second', 'pgtap-chosen')]), 1, 'The staff is reminded to choose');
select isnt(pg_temp.notifications_titled('second', 'Kies je blokken'), null, 'In the words of a con whose staff chooses');

reset role;
insert into public.staff_days (staff_id, day_id, can_come, available_from, available_until)
values (pg_temp.staff_id('second', 'pgtap-chosen'), pg_temp.day_id(1, 'pgtap-chosen'), true, '12:00', '16:00');
select pg_temp.sign_in('second');
select lives_ok(
	format('select public.choose_blocks(%s, false, null)', pg_temp.day_id(1, 'pgtap-chosen')),
	'A no takes the part of the day with it'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Several people and blocks at once: the most per block counts for everyone together, who cannot come is refused, one
-- request is made per stretch of blocks with one notification, the event team answers with a line of its own, and who
-- asked takes the request back.
-- ===================================================================================================

select pg_temp.make_con('Con met gaten');

insert into public.staff_days (staff_id, day_id, can_come)
select pg_temp.staff_id('third'), day_id, false from public.blocks where id = pg_temp.block_id(2, 1);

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

-- Several people in one block.

select pg_temp.sign_in('first');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 1), pg_temp.staff_id('first')),
	'42501',
	null,
	'Someone on the staff plans nobody'
);

select pg_temp.sign_in('manager');
select lives_ok(
	format('select public.assign_to_block(%s, array[%s, %s, %s])', pg_temp.block_id(1, 1), pg_temp.staff_id('first'), pg_temp.staff_id('second'), pg_temp.staff_id('nobody')),
	'The event team puts three in a block at once'
);
select is(pg_temp.notification_count('first', 'ingepland') + pg_temp.notification_count('second', 'ingepland'), 2, 'Each with an account is told');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 1), pg_temp.staff_id('third')),
	'23514',
	'assign_to_block: the block is full',
	'A fourth does not fit'
);
select lives_ok(
	format('select public.assign_to_block(%s, array[%s])', pg_temp.block_id(1, 1), pg_temp.staff_id('first')),
	'Who stands there already takes no place more'
);
select is(pg_temp.notification_count('first', 'ingepland'), 1, 'And is not told again');
select throws_ok(
	format('select public.assign_to_block(%s, array[%s, %s])', pg_temp.block_id(2, 1), pg_temp.staff_id('first'), pg_temp.staff_id('third')),
	'23514',
	'assign_to_block: someone cannot come that day',
	'With one who cannot come nobody is planned'
);
select throws_ok(format('select public.assign_to_block(%s, array[]::bigint[])', pg_temp.block_id(1, 1)), 'P0002', null, 'An empty list is refused');

select public.assign_to_block(block_id, array[pg_temp.staff_id('first')])
from unnest(array[pg_temp.block_id(1, 2), pg_temp.block_id(1, 4), pg_temp.block_id(2, 1)]) as planned (block_id);

-- Out of several blocks: the first two and the last of one day, and one of the next.

select pg_temp.sign_in('first');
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
select is(pg_temp.notification_count('manager', 'kan toch niet'), 1, 'The event manager hears it once');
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
select pg_temp.sign_in('second');
select is(
	pg_temp.rows_changed($change$ delete from public.roster_withdrawals $change$),
	0,
	'Nobody else does'
);

-- The event team answers with a line of its own.

select pg_temp.sign_in('manager');
select is((select count(*)::integer from public.roster_withdrawals), 2, 'The event team reads the two that are left');
select lives_ok(
	format('select public.decide_withdrawal(%s, false, %L)', (select id from public.roster_withdrawals order by starts_at limit 1), ' Kun je tot 13:00 blijven? '),
	'No, with a line'
);
select lives_ok(
	format('select public.decide_withdrawal(%s, true)', (select id from public.roster_withdrawals order by starts_at desc limit 1)),
	'Yes, without one'
);

select pg_temp.sign_in('first');
select is((select answer from public.roster_withdrawals where status = 'kept'), 'Kun je tot 13:00 blijven?', 'The line stands with the request');
select is((select count(*)::integer from public.notifications where body like '%“Kun je tot 13:00 blijven?”'), 1, 'And in the notification');
select is(
	(select count(*)::integer from public.roster_entries where staff_id = pg_temp.staff_id('first')),
	3,
	'Only the block of the yes is gone'
);
select is(
	pg_temp.rows_changed($change$ delete from public.roster_withdrawals where status = 'kept' $change$),
	1,
	'An answer that is read can go too'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Asking the staff to fill a gap: the event team asks several people at once, whoever says yes first stands in the
-- block and the others hear it is arranged, also when someone was planned in meanwhile; who was asked reads the ask and
-- only their own answer.
-- ===================================================================================================

-- These tests hide a roster people stand in to see that nothing tells the staff; the dashboard cannot switch it that way.
alter table public.con_editions disable trigger keep_roster_way_in_use;

select pg_temp.make_con('Con met een gat');

insert into public.staff_days (staff_id, day_id, can_come)
select pg_temp.staff_id('third'), day_id, false from public.blocks where id = pg_temp.block_id(2, 1);

-- One is needed per block. The first stands in the first block of day one; the others have a gap.

update public.con_editions set min_per_block = 1 where event_id = pg_temp.event_id();
insert into public.roster_entries (block_id, staff_id) values (pg_temp.block_id(1, 1), pg_temp.staff_id('first'));

create function pg_temp.last_notification(handle text)
returns text
language sql
security definer
as $$
	select notification.title || ' | ' || notification.body
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle
	order by notification.id desc
	limit 1;
$$;

create function pg_temp.ask_id(day_number integer, number integer)
returns bigint
language sql
security definer
as $$
	select id from public.shift_asks where block_id = pg_temp.block_id(day_number, number) order by id desc limit 1;
$$;

select pg_temp.sign_in('first');
select throws_ok(
	$call$ select public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('second')]) $call$,
	'42501', null, 'Someone on the staff asks nobody'
);

select pg_temp.sign_in('manager');
select is(
	public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('first'), pg_temp.staff_id('second'), pg_temp.staff_id('nobody')]),
	2, 'The event team asks two at once; who has no account cannot answer, so is left out'
);
select matches(pg_temp.last_notification('first'), '^Kun je [a-z]+ tot 14:00 blijven\? \| Con met een gat · Wie het eerst ja zegt, staat erin\.$', 'Who stands right before it is asked to stay');
select matches(pg_temp.last_notification('second'), '^Kun je [a-z]+ 12:00 – 14:00 op de stand staan\?', 'Who does not is asked to stand there');
select throws_ok(
	$call$ select public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('first')]) $call$,
	'P0002', 'ask_staff: nobody to ask', 'Nobody is asked twice'
);
select throws_ok(
	$call$ select public.ask_staff(pg_temp.block_id(2, 1), array[pg_temp.staff_id('third')]) $call$,
	'P0002', 'ask_staff: nobody to ask', 'Nor who cannot come that day'
);
select is(public.ask_staff(pg_temp.block_id(1, 2), array[pg_temp.staff_id('third')]), 1, 'Another is added to the same ask');
select is((select count(*)::integer from public.shift_asks), 1, 'So there is one ask');
select is((select asked_count from public.shift_asks), 3, 'About three people');

-- Who was asked reads the ask, and only their own answer.

select pg_temp.sign_in('second');
select is((select asked_count from public.shift_asks), 3, 'Who was asked reads how many were');
select is((select count(*)::integer from public.shift_ask_answers), 1, 'But only their own answer');
select is(public.answer_ask(pg_temp.ask_id(1, 2), false), false, 'One says no');
select is((select can_help from public.shift_ask_answers), false, 'Which is kept');
select is((select count(*)::integer from public.roster_entries where block_id = pg_temp.block_id(1, 2)), 0, 'And plans nobody');
select throws_ok(
	$call$ update public.shift_ask_answers set can_help = true $call$,
	'42501', null, 'An answer changes only through the function'
);

select pg_temp.sign_in('first');
select is(public.answer_ask(pg_temp.ask_id(1, 2), true), true, 'The first to say yes stands in the block');
select is((select count(*)::integer from public.roster_entries where block_id = pg_temp.block_id(1, 2) and staff_id = pg_temp.staff_id('first')), 1, 'In the roster too');
select matches(pg_temp.last_notification('manager'), '^Name kan tot 14:00 blijven \| [a-z]+ 12:00 – 14:00 · Con met een gat$', 'The event manager hears it');
select is((select filled_by from public.shift_asks), pg_temp.staff_id('first'), 'The ask says who filled it');
select is(pg_temp.last_notification('third'), 'Al geregeld: Name staat er 12:00 – 14:00 | Je hoeft niets te doen. · Con met een gat', 'Who had not answered hears it is arranged');
select isnt(pg_temp.last_notification('second'), pg_temp.last_notification('third'), 'Who said no does not');

select pg_temp.sign_in('third');
select is(public.answer_ask(pg_temp.ask_id(1, 2), true), false, 'A yes after that is too late');
select is((select count(*)::integer from public.roster_entries where block_id = pg_temp.block_id(1, 2)), 1, 'And plans nobody more');
select is(pg_temp.rows_changed($change$ update public.shift_ask_answers set read_at = now() $change$), 1, 'They mark it as seen');

-- Someone planned in meanwhile closes an ask, and an ask nobody can help with says so.

select pg_temp.sign_in('manager');
select is(public.ask_staff(pg_temp.block_id(1, 3), array[pg_temp.staff_id('second'), pg_temp.staff_id('third')]), 2, 'Another block is asked about');
select lives_ok($call$ select public.assign_to_block(pg_temp.block_id(1, 3), array[pg_temp.staff_id('nobody')]) $call$, 'Then the event team plans someone in itself');
select isnt((select filled_at from public.shift_asks where block_id = pg_temp.block_id(1, 3)), null, 'Which closes the ask');
select is(pg_temp.last_notification('second'), 'Al geregeld: Iemand staat er 14:00 – 16:00 | Je hoeft niets te doen. · Con met een gat', 'And tells who was asked');
select is(public.ask_staff(pg_temp.block_id(1, 4), array[pg_temp.staff_id('second')]), 1, 'A third block');
select pg_temp.sign_in('second');
select is(public.answer_ask(pg_temp.ask_id(1, 4), false), false, 'The only one asked says no');
select matches(pg_temp.last_notification('manager'), '^Niemand die je vroeg kan \| [a-z]+ 16:00 – 18:00', 'The event manager hears that nobody can');
select pg_temp.sign_in('first');
select throws_ok($call$ select public.answer_ask(pg_temp.ask_id(1, 4), true) $call$, '42501', null, 'Who was not asked cannot answer');
select is((select count(*)::integer from public.shift_asks where block_id = pg_temp.block_id(1, 4)), 0, 'Nor read the ask');

-- A block that needs two: one asked person is planned in, then another says yes.

reset role;
update public.con_editions set min_per_block = 2 where event_id = pg_temp.event_id();
delete from public.staff_days where staff_id = pg_temp.staff_id('third');
select pg_temp.sign_in('manager');
select is(public.ask_staff(pg_temp.block_id(2, 3), array[pg_temp.staff_id('second'), pg_temp.staff_id('third'), pg_temp.staff_id('first')]), 3, 'Three are asked for a block that needs two');
select lives_ok($call$ select public.assign_to_block(pg_temp.block_id(2, 3), array[pg_temp.staff_id('second')]) $call$, 'One of them is planned in');
select is((select filled_at from public.shift_asks where block_id = pg_temp.block_id(2, 3)), null, 'One is not enough, so the ask stays open');
select pg_temp.sign_in('third');
select is(public.answer_ask(pg_temp.ask_id(2, 3), true), true, 'Another says yes');
select ok(pg_temp.last_notification('second') not like 'Al geregeld: Name staat er 14:00 – 16:00%', 'Who stands there already does not hear that there is nothing to do');
select ok(pg_temp.last_notification('first') like 'Al geregeld: Name staat er 14:00 – 16:00%', 'Who does not, does');
select pg_temp.sign_in('second');
select is(public.answer_ask(pg_temp.ask_id(2, 3), true), true, 'And a late yes of who stands there is still true');

-- A roster that is dealt out again tells the staff nothing through an ask either.

reset role;
update public.con_editions set team_fills_roster = true, roster_sent_at = null where event_id = pg_temp.event_id();
select pg_temp.sign_in('third');
select is((select count(*)::integer from public.shift_asks), 0, 'Who was asked does not read the ask while the roster is dealt out');
select throws_ok($call$ select public.answer_ask(pg_temp.ask_id(1, 3), true) $call$, '23514', 'answer_ask: there is no roster to join', 'Nor answers it');
select pg_temp.sign_in('manager');
select is((select count(*)::integer from public.shift_asks), 4, 'The event team reads every ask');

-- Filling the place closes the ask without a word while the roster is dealt out.

reset role;
update public.con_editions set team_fills_roster = false, min_per_block = 1 where event_id = pg_temp.event_id();
select pg_temp.sign_in('manager');
select is(public.ask_staff(pg_temp.block_id(2, 2), array[pg_temp.staff_id('second')]), 1, 'Someone is asked about another block');
reset role;
update public.con_editions set team_fills_roster = true where event_id = pg_temp.event_id();
select pg_temp.sign_in('manager');
select lives_ok($call$ select public.assign_to_block(pg_temp.block_id(2, 2), array[pg_temp.staff_id('third')]) $call$, 'The event team puts someone else there while it deals out');
select ok(pg_temp.last_notification('second') not like 'Al geregeld: Name staat er 12:00 – 14:00%', 'Who was asked does not hear who stands there');

rollback to savepoint shared_setup;

-- ===================================================================================================
-- "Ik ben later": someone on the staff says from when they are there for their own shift, changes it and takes it back,
-- only before it starts and during it; the event manager hears it with their line, colleagues read the moment but not
-- the line. first goes by a name of their own here.
-- ===================================================================================================

-- These tests hide a roster people stand in to see that nothing tells the staff; the dashboard cannot switch it that way.
alter table public.con_editions disable trigger keep_roster_way_in_use;

update public.members set discord_name = 'Name Surname 2' where discord_handle = 'first';

select pg_temp.make_con('Con met vertraging');

-- The first stands in the first two blocks of day one and in the last, the second in the first.

insert into public.roster_entries (block_id, staff_id)
values
	(pg_temp.block_id(1, 1), pg_temp.staff_id('first')),
	(pg_temp.block_id(1, 2), pg_temp.staff_id('first')),
	(pg_temp.block_id(1, 4), pg_temp.staff_id('first')),
	(pg_temp.block_id(1, 1), pg_temp.staff_id('second'));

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
	where member.discord_handle = 'manager'
	order by notification.id desc
	limit 1;
$$;

select pg_temp.sign_in('first');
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
	$call$ insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at) values (pg_temp.staff_id('second'), pg_temp.start_of(1, 1), pg_temp.start_of(1, 1, 30)) $call$,
	'42501', null, 'Nobody writes it past the function'
);

select pg_temp.sign_in('second');
select is((select count(*)::integer from public.late_arrivals), 1, 'A colleague reads from when they are there');
select is((select count(*)::integer from public.notifications where body like '%trein%'), 0, 'But not their line');

select pg_temp.sign_in('manager');
select is((select count(*)::integer from public.late_arrivals), 1, 'The event team reads it too');

select pg_temp.sign_in('first');
select lives_ok($call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1)) $call$, 'They take it back');
select is((select count(*)::integer from public.late_arrivals), 0, 'And it is gone');
select ok(pg_temp.told_manager() like 'Name Surname 2 is toch op tijd: % 10:00 – 14:00 · Con met vertraging', 'The event manager hears that too');

-- A shift that started, and a roster that is dealt out again.

reset role;
update public.blocks set starts_at = now() - interval '10 minutes' where id = pg_temp.block_id(1, 1);
select pg_temp.sign_in('first');
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 1), pg_temp.start_of(1, 1, 30)) $call$,
	'23514', 'report_late: the shift has started', 'Once the shift has started it is too late to say'
);
reset role;
update public.con_editions set team_fills_roster = true, roster_sent_at = null where event_id = pg_temp.event_id();
select pg_temp.sign_in('first');
select throws_ok(
	$call$ select public.report_late(pg_temp.event_id(), pg_temp.start_of(1, 4), pg_temp.start_of(1, 4, 30)) $call$,
	'23514', 'report_late: that is not a shift of yours', 'A roster that is not sent yet does not tell that they stand there'
);
reset role;
insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at)
values (pg_temp.staff_id('first'), pg_temp.start_of(1, 4), pg_temp.start_of(1, 4, 30));
select pg_temp.sign_in('second');
select is((select count(*)::integer from public.late_arrivals), 0, 'Nor does what was said before tell a colleague');
select pg_temp.sign_in('first');
select is((select count(*)::integer from public.late_arrivals), 0, 'Or the one who said it');
select pg_temp.sign_in('manager');
select is((select count(*)::integer from public.late_arrivals), 1, 'The event team still reads it');

rollback to savepoint shared_setup;

-- ===================================================================================================
-- A part of the programme that moves on a con day: its host and whoever stands at the stand by then hear the new time,
-- nobody else does, and before the con nobody is told. This con is today and tomorrow.
-- ===================================================================================================

-- These tests hide a roster people stand in to see that nothing tells the staff; the dashboard cannot switch it that way.
alter table public.con_editions disable trigger keep_roster_way_in_use;

select pg_temp.make_con('Con met een quiz', 0);

-- The first stands in the first block of today, the second in the third; the third hosts the quiz.

insert into public.roster_entries (block_id, staff_id)
values
	(pg_temp.block_id(1, 1), pg_temp.staff_id('first')),
	(pg_temp.block_id(1, 3), pg_temp.staff_id('second'));

create function pg_temp.today()
returns date
language sql
as $$
	select (now() at time zone 'Europe/Amsterdam')::date;
$$;

insert into public.programme_items (event_id, day, starts_at, duration_minutes, title, host_member_id)
values
	(pg_temp.event_id(), pg_temp.today(), '10:30', 30, 'Quiz', (select id from public.members where discord_handle = 'third')),
	(pg_temp.event_id(), pg_temp.today() + 1, '10:30', 30, 'Karaoke', (select id from public.members where discord_handle = 'third'));

create function pg_temp.programme_notifications(handle text)
returns text
language sql
security definer
as $$
	select string_agg(notification.title || ' | ' || notification.body, ' ; ' order by notification.id)
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.href like '%deel=programma';
$$;

select pg_temp.sign_in('manager');
select lives_ok($call$ update public.programme_items set title = 'Anime Quiz', note = 'Bij de stand' where title = 'Quiz' $call$, 'Another title');
select is(pg_temp.programme_notifications('third'), null, 'Tells nobody');
select lives_ok($call$ update public.programme_items set starts_at = '15:30' where title = 'Anime Quiz' $call$, 'Another time');
select is(pg_temp.programme_notifications('third'), 'Anime Quiz begint om 15:30 | Was 10:30 · Con met een quiz', 'Tells the host');
select is(pg_temp.programme_notifications('second'), 'Anime Quiz begint om 15:30 | Was 10:30 · Con met een quiz', 'And who stands there by then');
select is(pg_temp.programme_notifications('first'), null, 'Not who stands there earlier');
select is(pg_temp.programme_notifications('manager'), null, 'Nor who moved it');
select lives_ok($call$ update public.programme_items set duration_minutes = 60 where title = 'Anime Quiz' $call$, 'A longer part');
select ok(pg_temp.programme_notifications('third') like '%; Anime Quiz duurt tot 16:30 | Con met een quiz', 'Says until when');
select lives_ok($call$ update public.programme_items set starts_at = '12:00' where title = 'Karaoke' $call$, 'A part of tomorrow');
select matches(pg_temp.programme_notifications('third'), '; Karaoke begint [a-z]+ 12:00 \| Was [a-z]+ 10:30 · Con met een quiz$', 'Tells its host too, with the day');
reset role;
update public.con_edition_days set day = day - 30 where event_id = pg_temp.event_id();
delete from public.notifications where href like '%deel=programma';
select pg_temp.sign_in('manager');
select lives_ok($call$ update public.programme_items set starts_at = '13:00' where title = 'Anime Quiz' $call$, 'A part of a con that is not on now');
select is(pg_temp.programme_notifications('third'), null, 'Tells nobody');
reset role;
update public.con_edition_days set day = day + 30 where event_id = pg_temp.event_id();

-- A roster that is still dealt out tells nobody where they stand.

reset role;
update public.con_editions set team_fills_roster = true, roster_sent_at = null where event_id = pg_temp.event_id();
delete from public.notifications where href like '%deel=programma';
select pg_temp.sign_in('manager');
update public.programme_items set starts_at = '15:00' where title = 'Anime Quiz';
select is(pg_temp.programme_notifications('second'), null, 'While the roster is dealt out only the host is told');

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Who takes what home at night: the event team chooses, whoever gets something hears what and when it has to be back,
-- also when that changes, and there is nothing to choose after the last day.
-- ===================================================================================================

select pg_temp.make_con('Con met een nacht');

insert into public.packing_list (event_id, name, staff_id)
select pg_temp.event_id(), name, pg_temp.staff_id('first')
from unnest(array['Camera', 'Prijzen', 'Banner']) as thing (name);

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

create function pg_temp.last_tonight_notification(handle text)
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

select pg_temp.sign_in('first');
select throws_ok($call$ select public.arrange_night(pg_temp.day_id(1), '[]') $call$, '42501', null, 'Someone on the staff arranges no night');

select pg_temp.sign_in('manager');
select lives_ok(
	$call$ select public.arrange_night(pg_temp.day_id(1), pg_temp.picks(array['Camera', 'Prijzen'], array['second', 'second'])) $call$,
	'The event team chooses who takes what'
);
select matches(pg_temp.last_tonight_notification('second'), '^Neem vannacht mee: Camera en Prijzen \| Breng het [a-z]+ 10:00 terug · Con met een nacht$', 'They hear what, and when it has to be back');
select isnt((select night_arranged_at from public.con_edition_days where id = pg_temp.day_id(1)), null, 'The night is arranged');
select is((select night_arranged_at from public.con_edition_days where id = pg_temp.day_id(2)), null, 'Only that one');
select lives_ok(
	$call$ select public.arrange_night(pg_temp.day_id(1), pg_temp.picks(array['Camera', 'Prijzen'], array['second', 'third'])) $call$,
	'It can change'
);
select matches(pg_temp.last_tonight_notification('third'), '^Neem vannacht mee: Prijzen ', 'Who gets something hears it');
select matches(pg_temp.last_tonight_notification('second'), '^Neem vannacht mee: Camera en Prijzen ', 'Who keeps a part is not told again');
select lives_ok($call$ select public.arrange_night(pg_temp.day_id(1), pg_temp.picks(array['Camera'], array['second'])) $call$, 'Less goes home');
select is(pg_temp.last_tonight_notification('third'), 'Je hoeft vannacht toch niets mee te nemen | Con met een nacht', 'Who has nothing left hears that');
select is((select count(*)::integer from public.packing_nights), 1, 'One thing goes home');
select throws_ok($call$ select public.arrange_night(pg_temp.day_id(2), '[]') $call$, '23514', 'arrange_night: the con has no day after this one', 'After the last day there is no night to arrange');
select throws_ok(
	$call$ select public.arrange_night(pg_temp.day_id(1), '[{"item_id": 0, "staff_id": 0}]') $call$,
	'P0002', 'arrange_night: no such thing or staff on this con', 'Nor for a thing of another con'
);

reset role;
update public.events set status = 'concept' where id = pg_temp.event_id();
select pg_temp.sign_in('manager');
select throws_ok($call$ select public.arrange_night(pg_temp.day_id(1), '[]') $call$, '23514', 'arrange_night: the con is not published', 'Nor on a con that is not published');
reset role;
update public.events set status = 'published' where id = pg_temp.event_id();

select pg_temp.sign_in('first');
select is((select count(*)::integer from public.packing_nights), 1, 'The staff reads who takes what');
select throws_ok($call$ delete from public.packing_nights $call$, '42501', null, 'And changes nothing');

reset role;
delete from public.staff where id = pg_temp.staff_id('third');
select is((select count(*)::integer from public.packing_nights), 1, 'The thing still goes home with someone');
select pg_temp.sign_in('third');
select is((select count(*)::integer from public.packing_nights), 0, 'But someone who is not on the staff does not read it');

rollback to savepoint shared_setup;

-- ===================================================================================================
-- The push 30 minutes before a shift (once per shift, with the whole shift and who stands there too; not for a shift
-- further away or one that started, nor for a con in concept), and "Mee naar huis": only who brings a thing ticks it.
-- People and cons of its own.
-- ===================================================================================================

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

-- Who stands where. sr_soon has blocks 2 and 3 (one shift) with sr_with and Lotte in block 2; sr_started's shift
-- began 10 minutes ago; sr_later stands only in 3 hours. Lotte has no account, so staff_id() knows her as 'nobody'.
insert into public.roster_entries (block_id, staff_id, created_at)
values
	(pg_temp.block_id(1, 1, 'pgtap-shift-con'), pg_temp.staff_id('sr_started', 'pgtap-shift-con'), now() - interval '3 minutes'),
	(pg_temp.block_id(1, 2, 'pgtap-shift-con'), pg_temp.staff_id('sr_soon', 'pgtap-shift-con'), now() - interval '3 minutes'),
	(pg_temp.block_id(1, 2, 'pgtap-shift-con'), pg_temp.staff_id('sr_with', 'pgtap-shift-con'), now() - interval '2 minutes'),
	(pg_temp.block_id(1, 2, 'pgtap-shift-con'), pg_temp.staff_id('nobody', 'pgtap-shift-con'), now() - interval '1 minute'),
	(pg_temp.block_id(1, 3, 'pgtap-shift-con'), pg_temp.staff_id('sr_soon', 'pgtap-shift-con'), now() - interval '3 minutes'),
	(pg_temp.block_id(1, 4, 'pgtap-shift-con'), pg_temp.staff_id('sr_later', 'pgtap-shift-con'), now() - interval '3 minutes'),
	(pg_temp.block_id(1, 1, 'pgtap-shift-concept'), pg_temp.staff_id('sr_concept', 'pgtap-shift-concept'), now() - interval '3 minutes');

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
	((select id from public.events where slug = 'pgtap-shift-con'), 'Verlengsnoer', pg_temp.staff_id('sr_soon', 'pgtap-shift-con')),
	((select id from public.events where slug = 'pgtap-shift-con'), 'Banner', pg_temp.staff_id('sr_with', 'pgtap-shift-con'));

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
