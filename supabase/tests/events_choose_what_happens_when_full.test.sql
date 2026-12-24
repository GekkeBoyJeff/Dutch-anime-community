-- pgTAP tests for "Als het vol is" (migration choose_what_happens_when_full): an event has a waiting list unless the
-- event team turns it off; only the event team changes that; sign_up() puts a new signup on the waiting list of a
-- full event that has one, and turns it away from a full event that has none. Everything runs in one transaction that
-- is rolled back at the end.

begin;

select plan(9);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d1000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-full-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '6100000000000000' || person.number,
	('d1000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'full_member_1', 'member'),
		(2, 'full_member_2', 'member'),
		(3, 'full_member_3', 'member'),
		(4, 'full_event_manager', 'event_manager')
) as person (number, handle, rank);

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit)
values
	('pgtap-full-waitlist', 'meetup', 'published', 'Samen naar de bios', now() + interval '10 days', 'Leiden', 1),
	('pgtap-full-closed', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '10 days', 'Den Haag', 1);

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

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

-- ---------------------------------------------------------------------------------------------------
-- The column: a waiting list unless the event team turns it off
-- ---------------------------------------------------------------------------------------------------

select is(
	(select has_waitlist from public.events where slug = 'pgtap-full-waitlist'),
	true,
	'an event has a waiting list unless it is turned off'
);

select pg_temp.sign_in('full_member_1');
update public.events set has_waitlist = false where slug = 'pgtap-full-closed';
reset role;
select is(
	(select has_waitlist from public.events where slug = 'pgtap-full-closed'),
	true,
	'a member cannot turn the waiting list off (RLS lets the update touch no row)'
);

select pg_temp.sign_in('full_event_manager');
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

select pg_temp.sign_in('full_member_1');
select is(public.sign_up(pg_temp.event_id('pgtap-full-waitlist'))::text, 'signed_up', 'the first takes the only spot');
select is(public.sign_up(pg_temp.event_id('pgtap-full-closed'))::text, 'signed_up', 'also at the event without a waiting list');

select pg_temp.sign_in('full_member_2');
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

select * from finish();
rollback;
