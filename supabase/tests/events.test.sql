-- pgTAP tests for Evenementen: who reads and writes events, programmes and addresses, signing up and the waiting list,
-- what happens when an event is full, and the amount of a contribution. Each group starts from the setup above it:
-- after every group but the last, the file rolls back to the savepoint shared_setup. The last group is not rolled back,
-- or finish() would find no checks at all.

begin;
\ir test_people.psql

select plan(73);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('ev_member_1');
select pg_temp.make_member('ev_member_2');
select pg_temp.make_member('ev_member_3', name => 'Name Surname 3');
select pg_temp.make_member('ev_member_4');
select pg_temp.make_member('ev_stand_staff', 'stand_staff');
select pg_temp.make_member('ev_event_manager', 'event_manager');
select pg_temp.make_member('ev_yakuza', 'yakuza');

-- The id of a test event.
create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

savepoint shared_setup;

-- ===================================================================================================
-- Events and signing up: who reads and writes events, programmes and addresses; signing up with a limit and the waiting
-- list in order; a cancelled spot offered to the first who waits (24 hours to take it); deleting with notifications;
-- the names on an event; the reminder; a deleted account; and the photo bucket.
-- ===================================================================================================

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, signup_limit)
values
	('pgtap-meetup', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '10 days', now() + interval '10 days 5 hours', 'Den Haag', 2),
	('pgtap-concept', 'online', 'concept', 'Kerst-watchparty', now() + interval '20 days', null, null, null),
	('pgtap-open', 'online', 'published', 'Watchparty', now() + interval '5 days', null, 'Discord #bioscoop', null),
	('pgtap-past', 'meetup', 'published', 'Halloween', now() - interval '20 days', now() - interval '19 days', 'Leiden', null);

insert into public.event_addresses (event_id, address)
select id, 'Spellencafé De Dobbelsteen, Prinsestraat 12, Den Haag' from public.events where slug = 'pgtap-meetup';

-- Publishing the events above told every member; start the counts below from zero.
delete from public.notifications;

-- The signup status of a test person for a test event, read as the owner.
create function pg_temp.status_of(handle text, event_slug text)
returns text
language sql
as $$
	select signup.status::text
	from public.signups as signup
	join public.members as member on member.id = signup.member_id
	where member.discord_handle = handle and signup.event_id = pg_temp.event_id(event_slug);
$$;

-- How many notifications a test person has, read as the owner.
create function pg_temp.notifications_of(handle text, notification_kind text)
returns integer
language sql
as $$
	select count(*)::int
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.kind::text = notification_kind;
$$;

-- ---------------------------------------------------------------------------------------------------
-- RLS, grants and who sees what
-- ---------------------------------------------------------------------------------------------------

select is(
	(
		select count(*)::int from pg_tables
		where schemaname = 'public' and tablename in ('events', 'event_addresses', 'programme_items', 'signups') and rowsecurity
	),
	4,
	'RLS is enabled on the four event tables'
);

set local role anon;
select throws_ok('select * from public.events', '42501', null, 'anon reads no events at all, so never a concept');
select throws_ok('select * from public.signups', '42501', null, 'anon reads no signups');
reset role;

select pg_temp.sign_in('ev_member_1');
select is((select count(*)::int from public.events where slug = 'pgtap-concept'), 0, 'a member does not see a concept');
select is((select count(*)::int from public.events where slug like 'pgtap-%'), 3, 'a member sees the published events');
select is(
	(select count(*)::int from public.event_people(pg_temp.event_id('pgtap-concept'))),
	0,
	'a member gets no names for a concept'
);

select pg_temp.sign_in('ev_stand_staff');
select is((select count(*)::int from public.events where slug = 'pgtap-concept'), 0, 'stand-staff (read access) does not see a concept');

select pg_temp.sign_in('ev_event_manager');
select is((select count(*)::int from public.events where slug = 'pgtap-concept'), 1, 'the event manager sees a concept');

select pg_temp.sign_in('ev_yakuza');
select is((select count(*)::int from public.events where slug = 'pgtap-concept'), 1, 'a yakuza sees a concept');
select pg_temp.sign_out();

select ok(
	not has_table_privilege('authenticated', 'public.events', 'delete')
		and not has_table_privilege('authenticated', 'public.signups', 'insert')
		and not has_table_privilege('authenticated', 'public.signups', 'update')
		and not has_table_privilege('authenticated', 'public.signups', 'delete'),
	'nobody deletes events or writes signups directly: only the functions do'
);
select ok(
	not has_column_privilege('authenticated', 'public.events', 'kind', 'update')
		and not has_column_privilege('authenticated', 'public.events', 'slug', 'update'),
	'the kind and the address of an event cannot change after it is made'
);
select ok(
	not has_function_privilege('anon', 'public.sign_up(bigint)', 'execute')
		and not has_function_privilege('authenticated', 'private.fill_open_spots(bigint)', 'execute')
		and not has_function_privilege('authenticated', 'private.send_event_reminders()', 'execute'),
	'anon cannot sign up, and the helpers are not callable from the browser'
);

-- ---------------------------------------------------------------------------------------------------
-- No writes without edit access
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_member_1');
select throws_ok(
	$$ insert into public.events (slug, kind, name, starts_at) values ('pgtap-mine', 'meetup', 'Mijn feest', now() + interval '1 day') $$,
	'42501', null, 'a member cannot plan an event'
);
update public.events set name = 'Gehackt' where slug = 'pgtap-meetup';
select throws_ok(
	$$ insert into public.programme_items (event_id, starts_at, title) values (pg_temp.event_id('pgtap-meetup'), '14:00', 'Gehackt') $$,
	'42501', null, 'a member cannot add to a programme'
);
select throws_ok(
	$$ insert into public.signups (event_id, member_id, status) values (pg_temp.event_id('pgtap-meetup'), 1, 'signed_up') $$,
	'42501', null, 'a member cannot write a signup directly'
);
select throws_ok(
	$$ select public.delete_event(pg_temp.event_id('pgtap-meetup')) $$,
	'42501', null, 'a member cannot delete an event'
);
select throws_ok(
	$$ insert into storage.objects (bucket_id, name) values ('event-photos', 'gehackt.jpg') $$,
	'42501', null, 'a member cannot upload an event photo'
);
select is((select count(*)::int from public.search_hosts('Name')), 0, 'a member cannot search for hosts');

select pg_temp.sign_in('ev_stand_staff');
update public.events set name = 'Gehackt' where slug = 'pgtap-meetup';
select pg_temp.sign_out();
select is((select name from public.events where slug = 'pgtap-meetup'), 'Spelletjesmiddag', 'a member and stand-staff change nothing');

-- ---------------------------------------------------------------------------------------------------
-- The event team plans
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_event_manager');
select lives_ok(
	$$ insert into public.events (slug, kind, name, starts_at) values ('pgtap-new', 'meetup', 'Samen naar de bios', now() + interval '30 days') $$,
	'the event manager plans a concept'
);
select lives_ok(
	$$ insert into public.programme_items (event_id, starts_at, title, host_member_id)
	   values (pg_temp.event_id('pgtap-new'), '14:30', 'Verzamelen bij de kassa', (select id from public.members where discord_handle = 'ev_member_2')) $$,
	'the event manager adds a programme part with a host'
);
select throws_ok(
	$$ update public.events set kind = 'con' where slug = 'pgtap-new' $$,
	'42501', null, 'the kind is fixed after the event is made'
);
select throws_ok(
	$$ update public.events set status = 'published' where slug = 'pgtap-new' $$,
	'23514', null, 'an event cannot be published without a place'
);
select lives_ok(
	$$ insert into storage.objects (bucket_id, name) values ('event-photos', 'pgtap-photo.jpg') $$,
	'the event manager uploads an event photo'
);
select ok(
	(select count(*)::int from public.search_hosts('Name Surname')) > 0,
	'the event manager finds hosts by name'
);
select ok(
	(select bool_and(handle is not null and rank is not null) from public.search_hosts('Name Surname')),
	'each with their Discord name and rank'
);
select pg_temp.sign_out();

-- ---------------------------------------------------------------------------------------------------
-- Signing up: the limit and the waiting list in order
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_member_1');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'signed_up', 'the first gets a spot');
select pg_temp.sign_in('ev_member_2');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'signed_up', 'the second gets the last spot');
select pg_temp.sign_in('ev_member_3');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'waitlist', 'the third goes on the waiting list');
select pg_temp.sign_in('ev_member_4');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'waitlist', 'the fourth goes on the waiting list too');
select pg_temp.sign_in('ev_member_1');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'signed_up', 'signing up twice keeps your spot');
select pg_temp.sign_out();
select is(
	(select count(*)::int from public.signups where event_id = pg_temp.event_id('pgtap-meetup')),
	4,
	'signing up twice adds no second row'
);

select pg_temp.sign_in('ev_member_1');
select throws_ok(
	$$ select public.sign_up(pg_temp.event_id('pgtap-concept')) $$,
	'P0002', null, 'nobody signs up for a concept'
);
select throws_ok(
	$$ select public.sign_up(pg_temp.event_id('pgtap-past')) $$,
	'23514', null, 'nobody signs up for an event that is over'
);
select pg_temp.sign_out();

-- Two people signing up at the same moment cannot be run side by side in one pgTAP transaction. What makes it safe
-- is that sign_up locks the event row before it counts, so a second call waits; this checks the lock is there.
select ok(
	pg_get_functiondef('public.sign_up(bigint)'::regprocedure) ilike '%where id = target_event and status = ''published'' for update%',
	'sign_up locks the event before it counts the spots, so two people cannot take the last spot together'
);

-- ---------------------------------------------------------------------------------------------------
-- The address
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_member_1');
select is((select count(*)::int from public.event_addresses where event_id = pg_temp.event_id('pgtap-meetup')), 1, 'who has a spot reads the address');
select pg_temp.sign_in('ev_member_3');
select is((select count(*)::int from public.event_addresses where event_id = pg_temp.event_id('pgtap-meetup')), 0, 'who waits does not read the address');
select pg_temp.sign_in('ev_stand_staff');
select is((select count(*)::int from public.event_addresses where event_id = pg_temp.event_id('pgtap-meetup')), 0, 'who did not sign up does not read the address');
select pg_temp.sign_in('ev_event_manager');
select is((select count(*)::int from public.event_addresses where event_id = pg_temp.event_id('pgtap-meetup')), 1, 'the event team reads the address');
select pg_temp.sign_in('ev_stand_staff');
select is(
	(select count(*)::int from public.event_people(pg_temp.event_id('pgtap-meetup'))),
	4,
	'everyone signed in sees who comes to a published event'
);
select pg_temp.sign_out();

-- ---------------------------------------------------------------------------------------------------
-- Cancelling moves the waiting list
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_member_1');
select is(public.cancel_signup(pg_temp.event_id('pgtap-meetup')), 'Name Surname 3', 'cancelling says who got the offer');
select pg_temp.sign_out();
select is(pg_temp.status_of('ev_member_3', 'pgtap-meetup'), 'offered', 'the first on the waiting list got the spot offered');
select is(pg_temp.status_of('ev_member_4', 'pgtap-meetup'), 'waitlist', 'the second still waits');
select is(pg_temp.status_of('ev_member_1', 'pgtap-meetup'), null, 'who cancelled is on no list');
select is(pg_temp.notifications_of('ev_member_3', 'waitlist'), 1, 'who got the offer gets a notification');

select pg_temp.sign_in('ev_member_4');
select is(public.cancel_signup(pg_temp.event_id('pgtap-meetup')), null, 'leaving the waiting list gives nobody a spot');
select pg_temp.sign_in('ev_member_1');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'waitlist', 'who cancelled and signs up again joins the back of the list');
select pg_temp.sign_out();

-- ---------------------------------------------------------------------------------------------------
-- A new limit, a change, publishing, the reminder, a deleted account
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_event_manager');
update public.events set signup_limit = 3 where slug = 'pgtap-meetup';
select pg_temp.sign_out();
select is(pg_temp.status_of('ev_member_1', 'pgtap-meetup'), 'offered', 'a higher limit offers the waiting list its spots at once');

select pg_temp.sign_in('ev_event_manager');
update public.events set starts_at = starts_at + interval '1 hour' where slug = 'pgtap-meetup';
select pg_temp.sign_out();
select is(pg_temp.notifications_of('ev_member_2', 'events'), 1, 'a new time tells everyone on the list');

select pg_temp.sign_in('ev_event_manager');
update public.events set status = 'published', place = 'Leiden' where slug = 'pgtap-new';
select pg_temp.sign_out();
select ok(
	pg_temp.notifications_of('ev_stand_staff', 'events') = 1 and pg_temp.notifications_of('ev_event_manager', 'events') = 0,
	'publishing tells the members, not who published it'
);

update public.events set starts_at = date_trunc('day', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam' + interval '1 day 14 hours'
where slug = 'pgtap-meetup';
select private.send_event_reminders();
select is(pg_temp.notifications_of('ev_member_2', 'reminders'), 1, 'who has a spot is reminded the day before');

-- A banned member may sign up (decided on 20 November). The bans arrive with the Leden module; until then this
-- checks that sign_up holds no condition on bans that could turn them away.
select ok(
	pg_get_functiondef('public.sign_up(bigint)'::regprocedure) not ilike '%ban%',
	'sign_up turns nobody away for a ban'
);

select pg_temp.sign_in('ev_member_4');
select is(public.sign_up(pg_temp.event_id('pgtap-meetup'))::text, 'waitlist', 'with all three spots taken, a new signup waits');
select pg_temp.sign_out();
update public.members set auth_user_id = null where discord_handle = 'ev_member_2';
select is(pg_temp.status_of('ev_member_4', 'pgtap-meetup'), 'offered', 'a deleted account passes its spot to the waiting list');

-- ---------------------------------------------------------------------------------------------------
-- Deleting
-- ---------------------------------------------------------------------------------------------------

select is(
	(select count(*)::int from public.signups where event_id = pg_temp.event_id('pgtap-meetup') and member_id = (select id from public.members where discord_handle = 'ev_member_2')),
	0,
	'a deleted account is on no list'
);

select pg_temp.sign_in('ev_event_manager');
select is(public.delete_event(pg_temp.event_id('pgtap-meetup'), 'Het café is dicht.'), 3, 'deleting tells everyone on the list');
select pg_temp.sign_out();
select is((select count(*)::int from public.events where slug = 'pgtap-meetup'), 0, 'the event is gone');
select is(
	(
		select body from public.notifications as notification
		join public.members as member on member.id = notification.member_id
		where member.discord_handle = 'ev_member_3' and notification.title = 'Spelletjesmiddag gaat niet door'
	),
	'Het café is dicht.',
	'the message of the event team comes with it'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- "Als het vol is": an event has a waiting list unless the event team turns it off; only the event team changes that;
-- sign_up() puts a new signup on the waiting list of a full event that has one, and turns it away from a full event
-- that has none.
-- ===================================================================================================

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit)
values
	('pgtap-full-waitlist', 'meetup', 'published', 'Samen naar de bios', now() + interval '10 days', 'Leiden', 1),
	('pgtap-full-closed', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '10 days', 'Den Haag', 1);

-- ---------------------------------------------------------------------------------------------------
-- The column: a waiting list unless the event team turns it off
-- ---------------------------------------------------------------------------------------------------

select is(
	(select has_waitlist from public.events where slug = 'pgtap-full-waitlist'),
	true,
	'an event has a waiting list unless it is turned off'
);

select pg_temp.sign_in('ev_member_1');
update public.events set has_waitlist = false where slug = 'pgtap-full-closed';
reset role;
select is(
	(select has_waitlist from public.events where slug = 'pgtap-full-closed'),
	true,
	'a member cannot turn the waiting list off (RLS lets the update touch no row)'
);

select pg_temp.sign_in('ev_event_manager');
update public.events set has_waitlist = false where slug = 'pgtap-full-closed';
reset role;
select is(
	(select has_waitlist from public.events where slug = 'pgtap-full-closed'),
	false,
	'the event team turns the waiting list off'
);

-- ---------------------------------------------------------------------------------------------------
-- sign_up() on a full event
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ev_member_1');
select is(public.sign_up(pg_temp.event_id('pgtap-full-waitlist'))::text, 'signed_up', 'the first takes the only spot');
select is(public.sign_up(pg_temp.event_id('pgtap-full-closed'))::text, 'signed_up', 'also at the event without a waiting list');

select pg_temp.sign_in('ev_member_2');
select is(
	public.sign_up(pg_temp.event_id('pgtap-full-waitlist'))::text,
	'waitlist',
	'a full event with a waiting list puts the next on it'
);
select throws_ok(
	$$ select public.sign_up(pg_temp.event_id('pgtap-full-closed')) $$,
	'23514',
	'sign_up: the event is full',
	'a full event without a waiting list turns the next away'
);

reset role;
select is(
	(select count(*)::integer from public.signups where event_id = pg_temp.event_id('pgtap-full-closed')),
	1,
	'nobody was added to the event without a waiting list'
);

-- The lock that keeps two people from taking the last spot together is still in the new version.
select ok(
	pg_get_functiondef('public.sign_up(bigint)'::regprocedure) ilike '%where id = target_event and status = ''published'' for update%',
	'sign_up still locks the event before it counts the spots'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- The amount of a contribution: an event has none until the event team gives one, only the event team changes it, it is
-- never below nothing or above the limit of every amount, and the site's build reads it for a published event.
-- ===================================================================================================

insert into public.events (slug, kind, status, name, starts_at, place, contribution)
values ('pgtap-price-meetup', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '10 days', 'Den Haag', '€ 5 voor de zaal');

-- ---------------------------------------------------------------------------------------------------
-- The column: no amount until the event team gives one
-- ---------------------------------------------------------------------------------------------------

select is(
	(select contribution_cents from public.events where slug = 'pgtap-price-meetup'),
	null,
	'an event has no amount until one is given'
);

select pg_temp.sign_in('ev_member_1');
update public.events set contribution_cents = 500 where slug = 'pgtap-price-meetup';
reset role;
select is(
	(select contribution_cents from public.events where slug = 'pgtap-price-meetup'),
	null,
	'a member cannot give an event an amount (RLS lets the update touch no row)'
);

select pg_temp.sign_in('ev_event_manager');
update public.events set contribution_cents = 500 where slug = 'pgtap-price-meetup';
reset role;
select is(
	(select contribution_cents from public.events where slug = 'pgtap-price-meetup'),
	500,
	'the event team gives an event an amount'
);

-- ---------------------------------------------------------------------------------------------------
-- The check: never below nothing, never above the limit of every amount
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	$$ update public.events set contribution_cents = -1 where slug = 'pgtap-price-meetup' $$,
	'23514',
	null,
	'an amount below nothing is refused'
);

select throws_ok(
	$$ update public.events set contribution_cents = 10000001 where slug = 'pgtap-price-meetup' $$,
	'23514',
	null,
	'an amount above € 100.000 is refused'
);

-- ---------------------------------------------------------------------------------------------------
-- The site's build reads it
-- ---------------------------------------------------------------------------------------------------

set local role anon;
select is(
	(select contribution_cents from public.events where slug = 'pgtap-price-meetup'),
	500,
	'the site reads the amount of a published event'
);
reset role;

select * from finish();

rollback;
