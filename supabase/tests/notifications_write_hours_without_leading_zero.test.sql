-- pgTAP tests for the time of day in the notifications the database writes (migration
-- write_hours_without_leading_zero): that private.format_clock_time() writes "9:40" in Dutch time, in winter and in
-- summer; that the time span of a con's roster and the reminder of an event use it; and that the browser cannot call
-- it. The push before a shift: remind_before_shift_and_tick_taken_home.test.sql. Everything runs in one transaction that
-- is rolled back at the end; it makes its own person and event.

begin;

select plan(7);

-- ---------------------------------------------------------------------------------------------------
-- A test person with a spot on an event tomorrow at 9:30, created as the database owner.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('ec100000-0000-4000-8000-000000000001', 'pgtap-hours-1@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values ('79800000000000001', 'ec100000-0000-4000-8000-000000000001', 'Name Surname', 'wh_member', 'member');

insert into public.events (slug, kind, status, name, starts_at, place)
values (
	'pgtap-hours-tomorrow',
	'meetup',
	'published',
	'Pgtap uren',
	((now() at time zone 'Europe/Amsterdam')::date + 1 + time '09:30') at time zone 'Europe/Amsterdam',
	'Den Haag'
);

insert into public.signups (event_id, member_id, status)
select event.id, member.id, 'signed_up'
from public.events as event, public.members as member
where event.slug = 'pgtap-hours-tomorrow' and member.discord_handle = 'wh_member';


-- ---------------------------------------------------------------------------------------------------
-- The time of day (4)
-- ---------------------------------------------------------------------------------------------------

select is(private.format_clock_time('2026-03-14 09:05+01'), '9:05', 'an hour below 10 has no leading zero');
select is(private.format_clock_time('2026-07-04 07:30+00'), '9:30', 'in Dutch time, also in summer');
select is(private.format_clock_time('2026-03-14 21:40+01'), '21:40', 'an hour of two digits stays as it is');
select is(private.format_clock_time('2026-03-14 00:00+01'), '0:00', 'midnight is 0:00');


-- ---------------------------------------------------------------------------------------------------
-- The notifications that use it (2)
-- ---------------------------------------------------------------------------------------------------

select is(
	private.dutch_time_span('2026-03-14 09:00+01', '2026-03-14 11:00+01'),
	'zaterdag 9:00 – 11:00',
	'the time span of a con''s roster'
);

select private.send_event_reminders();
select is(
	(
		select notification.body
		from public.notifications as notification
		join public.members as member on member.id = notification.member_id
		where member.discord_handle = 'wh_member' and notification.title = 'Morgen: Pgtap uren'
	),
	'Om 9:30 · Den Haag',
	'the reminder of an event the day before'
);


-- ---------------------------------------------------------------------------------------------------
-- Only the database calls it (1)
-- ---------------------------------------------------------------------------------------------------

select ok(
	not has_function_privilege('authenticated', 'private.format_clock_time(timestamptz)', 'execute')
		and not has_function_privilege('anon', 'private.format_clock_time(timestamptz)', 'execute'),
	'the browser cannot call it'
);

select * from finish();

rollback;
