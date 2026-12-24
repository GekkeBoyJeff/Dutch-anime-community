-- pgTAP tests for the waiting list with 24 hours to take a spot (migration offer_free_spots_for_24_hours): a free spot
-- is offered to the first who waits and held for them; take_offered_spot() turns the offer into a spot within its 24
-- hours and refuses after; an offer that is turned down goes to the next; pass_expired_offers() takes an offer that ran
-- out away, tells the member where the spot went and offers it to the next; nobody writes signups directly; and the
-- functions are only callable by who should. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(21);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d2000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-offer-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '6200000000000000' || number,
	('d2000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid,
	'Name Surname ' || number,
	'offer_member_' || number,
	'member'
from generate_series(1, 5) as number;

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit)
values ('pgtap-offer', 'meetup', 'published', 'Samen naar de bios', now() + interval '10 days', 'Leiden', 1);

-- Publishing the event above told every member; start the counts below from zero.
delete from public.notifications;

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads) and the authenticated role.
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

create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

create function pg_temp.event_id()
returns bigint
language sql
as $$
	select id from public.events where slug = 'pgtap-offer';
$$;

-- The status of one member on the test event, or null when they are on no list.
create function pg_temp.status_of(handle text)
returns text
language sql
as $$
	select signup.status::text
	from public.signups as signup
	join public.members as member on member.id = signup.member_id
	where member.discord_handle = handle and signup.event_id = pg_temp.event_id();
$$;

-- The newest notification of one member about the waiting list.
create function pg_temp.last_waitlist_notification(handle text)
returns text
language sql
as $$
	select notification.title || ' | ' || notification.body
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.kind = 'waitlist'
	order by notification.id desc
	limit 1;
$$;

-- ---------------------------------------------------------------------------------------------------
-- Who may call what, and nobody writes signups directly
-- ---------------------------------------------------------------------------------------------------

select ok(
	has_function_privilege('authenticated', 'public.take_offered_spot(bigint)', 'execute'),
	'a signed-in member may call take_offered_spot'
);
select ok(
	not has_function_privilege('anon', 'public.take_offered_spot(bigint)', 'execute'),
	'someone signed out may not call take_offered_spot'
);
select ok(
	not has_function_privilege('authenticated', 'private.pass_expired_offers()', 'execute'),
	'a member may not run the job that passes offers on'
);
select ok(
	exists (select 1 from cron.job where jobname = 'pass-expired-offers' and command = 'select private.pass_expired_offers()'),
	'the job runs on a schedule'
);

-- ---------------------------------------------------------------------------------------------------
-- A spot comes free: an offer, held for 24 hours
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('offer_member_1');
select public.sign_up(pg_temp.event_id());
select pg_temp.sign_in('offer_member_2');
select public.sign_up(pg_temp.event_id());
select pg_temp.sign_in('offer_member_3');
select public.sign_up(pg_temp.event_id());

select pg_temp.sign_in('offer_member_2');
select throws_ok(
	$$ update public.signups set status = 'signed_up' where member_id = (select private.current_member_id()) $$,
	'42501',
	null,
	'a member cannot give themselves a spot by writing the signups'
);
select throws_ok(
	$$ select public.take_offered_spot(pg_temp.event_id()) $$,
	'P0002',
	'take_offered_spot: no offer for you',
	'who only waits has no spot to take'
);

select pg_temp.sign_in('offer_member_1');
select is(public.cancel_signup(pg_temp.event_id()), 'Name Surname 2', 'cancelling says who got the offer');
select pg_temp.sign_out();

select is(pg_temp.status_of('offer_member_2'), 'offered', 'the first who waits gets the spot offered');
select ok(
	(select offer_expires_at between now() + interval '23 hours 59 minutes' and now() + interval '24 hours' from public.signups where status = 'offered' and event_id = pg_temp.event_id()),
	'the offer runs for 24 hours'
);
select is(
	pg_temp.last_waitlist_notification('offer_member_2'),
	'Er is een plek voor je bij Samen naar de bios | Je hebt 24 uur om hem te nemen. Daarna gaat hij naar de volgende op de wachtlijst.',
	'and a notification that says so'
);

select pg_temp.sign_in('offer_member_4');
select is(public.sign_up(pg_temp.event_id())::text, 'waitlist', 'an offered spot counts as taken, so a new signup waits');

-- ---------------------------------------------------------------------------------------------------
-- Turning an offer down passes it on
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('offer_member_2');
select is(public.cancel_signup(pg_temp.event_id()), 'Name Surname 3', 'turning the offer down passes it on');
select pg_temp.sign_out();
select is(pg_temp.status_of('offer_member_3'), 'offered', 'the next who waits gets the offer');

-- ---------------------------------------------------------------------------------------------------
-- Taking the offered spot
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('offer_member_3');
select is(public.take_offered_spot(pg_temp.event_id())::text, 'signed_up', 'who has an offer takes the spot');
select pg_temp.sign_out();
select is(
	(select offer_expires_at from public.signups where status = 'signed_up' and event_id = pg_temp.event_id()),
	null,
	'a spot that is taken has no deadline'
);

-- ---------------------------------------------------------------------------------------------------
-- An offer that runs out goes to the next
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('offer_member_5');
select public.sign_up(pg_temp.event_id());
select pg_temp.sign_in('offer_member_3');
select public.cancel_signup(pg_temp.event_id());
select pg_temp.sign_out();

-- offer_member_4 now has the offer and lets it run out.
update public.signups set offer_expires_at = now() - interval '1 minute' where status = 'offered' and event_id = pg_temp.event_id();

select pg_temp.sign_in('offer_member_4');
select throws_ok(
	$$ select public.take_offered_spot(pg_temp.event_id()) $$,
	'23514',
	'take_offered_spot: the 24 hours have passed',
	'after 24 hours the spot cannot be taken'
);
select pg_temp.sign_out();

select private.pass_expired_offers();

select is(pg_temp.status_of('offer_member_4'), null, 'who let the offer run out leaves the list');
select is(
	pg_temp.last_waitlist_notification('offer_member_4'),
	'Je 24 uur voor Samen naar de bios zijn om | Je nam de plek niet op tijd. Je plek ging naar Name Surname 5.',
	'and is told where the spot went'
);
select is(pg_temp.status_of('offer_member_5'), 'offered', 'the next who waits gets the offer');

-- With nobody left to offer it to, the spot is simply free again.
update public.signups set offer_expires_at = now() - interval '1 minute' where status = 'offered' and event_id = pg_temp.event_id();
select private.pass_expired_offers();
select is(
	pg_temp.last_waitlist_notification('offer_member_5'),
	'Je 24 uur voor Samen naar de bios zijn om | Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.',
	'with nobody waiting, the spot is free again'
);
select is((select count(*)::integer from public.signups where event_id = pg_temp.event_id()), 0, 'and nobody is on the list');

select * from finish();
rollback;
