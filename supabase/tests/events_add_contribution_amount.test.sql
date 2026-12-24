-- pgTAP tests for the amount of a contribution (migration add_contribution_amount): an event has none until the event
-- team gives one, only the event team changes it, it is never below nothing or above the limit of every amount, and the
-- site's build reads it for a published event. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(6);

select pg_temp.make_member('price_member');
select pg_temp.make_member('price_event_manager', 'event_manager');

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
