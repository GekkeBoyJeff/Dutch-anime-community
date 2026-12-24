-- pgTAP tests for notifications.event_id (migration link_notifications_to_events): every function that links a
-- notification to an event's page also fills its event, the "is vol" notice still comes once, a notification goes
-- with its event, a member reads a notification's event only while they may see that event, and the policies on
-- notifications are as before. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(14);

-- ---------------------------------------------------------------------------------------------------
-- Test people and events, created as the database owner. Signups go in directly: the functions under test are
-- called as the database calls them.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9400000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-link-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7940000000000000' || person.number,
	('e9400000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ln_maker', 'event_manager'),
		(2, 'ln_one', 'member'),
		(3, 'ln_two', 'member')
) as person (number, handle, rank);

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit, created_by)
select seeded.slug, 'meetup', seeded.status::public.event_status, seeded.name, seeded.starts_at, 'Den Haag',
	seeded.signup_limit, maker.id
from (
	values
		('pgtap-link-open', 'published', 'Pgtap open', now() + interval '7 days', null),
		('pgtap-link-tomorrow', 'published', 'Pgtap morgen',
			((now() at time zone 'Europe/Amsterdam')::date + 1 + time '14:00') at time zone 'Europe/Amsterdam', null),
		('pgtap-link-waitlist', 'published', 'Pgtap wachtlijst', now() + interval '7 days', 1),
		('pgtap-link-full', 'published', 'Pgtap een plek', now() + interval '7 days', 1),
		('pgtap-link-concept', 'concept', 'Pgtap concept', now() + interval '7 days', null)
) as seeded (slug, status, name, starts_at, signup_limit)
cross join public.members as maker
where maker.discord_handle = 'ln_maker';

-- The id of a test event.
create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

-- The id of a test person.
create function pg_temp.member_id(handle text)
returns bigint
language sql
as $$
	select id from public.members where discord_handle = handle;
$$;

-- Adds a signup for a test person on a test event.
create function pg_temp.sign_up(event_slug text, handle text, signup_status text)
returns void
language sql
as $$
	insert into public.signups (event_id, member_id, status, offer_expires_at)
	values (
		pg_temp.event_id(event_slug),
		pg_temp.member_id(handle),
		signup_status::public.signup_status,
		case when signup_status = 'offered' then now() + interval '24 hours' end
	);
$$;

-- The event of a test person's notification with this title, or null.
create function pg_temp.event_of(handle text, notification_title text)
returns bigint
language sql
as $$
	select event_id
	from public.notifications
	where member_id = pg_temp.member_id(handle) and title = notification_title;
$$;

-- Signs in as a test person: puts their user id in the JWT claims (what auth.uid() reads) and switches to the
-- authenticated role, as a request from the browser would.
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

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- The column
-- ---------------------------------------------------------------------------------------------------

select col_type_is('public', 'notifications', 'event_id', 'bigint', 'a notification has the id of its event');
select fk_ok('public', 'notifications', 'event_id', 'public', 'events', 'id', 'the event of a notification is an event');


-- ---------------------------------------------------------------------------------------------------
-- Every function that links a notification to an event's page fills its event
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.event_of('ln_one', 'Nieuw: Pgtap open'),
	pg_temp.event_id('pgtap-link-open'),
	'a published event: notify_published_event() fills the event'
);

select pg_temp.sign_up('pgtap-link-open', 'ln_one', 'signed_up');
select private.notify_signups(pg_temp.event_id('pgtap-link-open'), 'Pgtap gewijzigd', 'Om 15:00');
select is(
	pg_temp.event_of('ln_one', 'Pgtap gewijzigd'),
	pg_temp.event_id('pgtap-link-open'),
	'a change for everyone on the list: notify_signups() fills the event'
);

select pg_temp.sign_up('pgtap-link-tomorrow', 'ln_one', 'signed_up');
select private.send_event_reminders();
select is(
	pg_temp.event_of('ln_one', 'Morgen: Pgtap morgen'),
	pg_temp.event_id('pgtap-link-tomorrow'),
	'the reminder the day before: send_event_reminders() fills the event'
);

select pg_temp.sign_up('pgtap-link-waitlist', 'ln_two', 'waitlist');
select private.fill_open_spots(pg_temp.event_id('pgtap-link-waitlist'));
select is(
	pg_temp.event_of('ln_two', 'Er is een plek voor je bij Pgtap wachtlijst'),
	pg_temp.event_id('pgtap-link-waitlist'),
	'a spot offered to the waiting list: fill_open_spots() fills the event'
);

update public.signups set offer_expires_at = now() - interval '1 minute'
where event_id = pg_temp.event_id('pgtap-link-waitlist') and member_id = pg_temp.member_id('ln_two');
select private.pass_expired_offers();
select is(
	pg_temp.event_of('ln_two', 'Je 24 uur voor Pgtap wachtlijst zijn om'),
	pg_temp.event_id('pgtap-link-waitlist'),
	'an offer that ran out: pass_expired_offers() fills the event'
);

select pg_temp.sign_up('pgtap-link-full', 'ln_one', 'signed_up');
select is(
	pg_temp.event_of('ln_maker', 'Pgtap een plek is vol'),
	pg_temp.event_id('pgtap-link-full'),
	'the last spot taken: notify_event_full() fills the event'
);

delete from public.signups where event_id = pg_temp.event_id('pgtap-link-full');
select pg_temp.sign_up('pgtap-link-full', 'ln_two', 'signed_up');
select is(
	(select count(*)::integer from public.notifications where title = 'Pgtap een plek is vol'),
	1,
	'full again after a cancellation: the maker is still told once, found by the event'
);


-- ---------------------------------------------------------------------------------------------------
-- A notification goes with its event, and its event only shows while the member may see it
-- ---------------------------------------------------------------------------------------------------

delete from public.events where slug = 'pgtap-link-full';
select is(
	(select count(*)::integer from public.notifications where title = 'Pgtap een plek is vol'),
	0,
	'deleting an event deletes its notifications'
);

insert into public.notifications (member_id, kind, title, href, event_id)
values (
	pg_temp.member_id('ln_one'),
	'events',
	'Pgtap over een concept',
	private.event_page_url(pg_temp.event_id('pgtap-link-concept')),
	pg_temp.event_id('pgtap-link-concept')
);

select pg_temp.sign_in('ln_one');
select is(
	(
		select count(*)::integer
		from public.notifications as notification
		join public.events as event on event.id = notification.event_id
		where notification.title = 'Pgtap over een concept'
	),
	0,
	'a member does not see the event of a notification about a concept, so it counts for no dot'
);


-- ---------------------------------------------------------------------------------------------------
-- The policies on notifications are as before
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	$$ update public.notifications set event_id = null $$,
	'42501',
	null,
	'a member cannot change the event of a notification'
);

select lives_ok(
	$$ update public.notifications set read_at = now() where event_id = (select id from public.events where slug = 'pgtap-link-open') $$,
	'a member marks their notifications about an event read'
);
select pg_temp.sign_out();

select policies_are(
	'public',
	'notifications',
	array['Members read their own notifications', 'Members mark their own notifications as read'],
	'notifications keep their two policies: read your own, mark your own read'
);

select * from finish();

rollback;
