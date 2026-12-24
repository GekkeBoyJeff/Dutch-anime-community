-- pgTAP tests for the amount of a contribution (migration add_contribution_amount): an event has none until the event
-- team gives one, only the event team changes it, it is never below nothing or above the limit of every amount, and the
-- site's build reads it for a published event. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(6);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e5000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-price-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '6500000000000000' || person.number,
	('e5000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'price_member', 'member'),
		(2, 'price_event_manager', 'event_manager')
) as person (number, handle, rank);

insert into public.events (slug, kind, status, name, starts_at, place, contribution)
values ('pgtap-price-meetup', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '10 days', 'Den Haag', '€ 5 voor de zaal');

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

-- ---------------------------------------------------------------------------------------------------
-- The column: no amount until the event team gives one
-- ---------------------------------------------------------------------------------------------------

select is(
	(select contribution_cents from public.events where slug = 'pgtap-price-meetup'),
	null,
	'an event has no amount until one is given'
);

select pg_temp.sign_in('price_member');
update public.events set contribution_cents = 500 where slug = 'pgtap-price-meetup';
reset role;
select is(
	(select contribution_cents from public.events where slug = 'pgtap-price-meetup'),
	null,
	'a member cannot give an event an amount (RLS lets the update touch no row)'
);

select pg_temp.sign_in('price_event_manager');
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
