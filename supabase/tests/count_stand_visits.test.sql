-- pgTAP tests for stand_visits() (migration count_stand_visits): a member gets the number of stand visits of a con
-- that is over, but still cannot read the scans themselves; a con that is not over, a concept and someone signed out
-- get nothing. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(8);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d3000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-visits-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '6300000000000000' || number,
	('d3000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid,
	'Name Surname ' || number,
	'visits_member_' || number,
	'member'
from generate_series(1, 4) as number;

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-visits-past', 'con', 'published', 'Heroes Made in Asia', now() - interval '30 days', now() - interval '29 days', 'Gorinchem'),
	('pgtap-visits-coming', 'con', 'published', 'Dutch Comic Con winter', now() + interval '10 days', now() + interval '11 days', 'Utrecht'),
	('pgtap-visits-concept', 'con', 'concept', 'Een con in de planning', now() - interval '60 days', now() - interval '59 days', null);

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (starts_at at time zone 'Europe/Amsterdam')::date, '10:00', '17:00'
from public.events
where slug like 'pgtap-visits-%';

-- Three cards scanned at the con that is over, one at the concept.
insert into public.scans (event_id, day_id, member_id, is_first_visit)
select day.event_id, day.id, member.id, true
from public.con_edition_days as day
join public.events as event on event.id = day.event_id
cross join public.members as member
where (event.slug = 'pgtap-visits-past' and member.discord_handle in ('visits_member_2', 'visits_member_3', 'visits_member_4'))
	or (event.slug = 'pgtap-visits-concept' and member.discord_handle = 'visits_member_2');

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

-- The visits stand_visits() gives for one test con, or null when it gives no row for it.
create function pg_temp.visits_of(event_slug text)
returns integer
language sql
as $$
	select visits from public.stand_visits(array[pg_temp.event_id(event_slug)]);
$$;

select ok(
	has_function_privilege('authenticated', 'public.stand_visits(bigint[])', 'execute'),
	'a signed-in member may call stand_visits'
);
select ok(
	not has_function_privilege('anon', 'public.stand_visits(bigint[])', 'execute'),
	'someone signed out may not call stand_visits'
);

-- visits_member_1 did not visit; the numbers are the same for any member.
select pg_temp.sign_in('visits_member_1');
select is(pg_temp.visits_of('pgtap-visits-past'), 3, 'a member gets the stand visits of a con that is over');
select is(
	(select count(*)::integer from public.scans where event_id = pg_temp.event_id('pgtap-visits-past')),
	0,
	'but cannot read the scans themselves'
);
select is(pg_temp.visits_of('pgtap-visits-coming'), null, 'a con that is not over gives no number');
select is(pg_temp.visits_of('pgtap-visits-concept'), null, 'a concept gives a member no number');

select pg_temp.sign_in('visits_member_2');
select is(
	(select count(*)::integer from public.scans where event_id = pg_temp.event_id('pgtap-visits-past')),
	1,
	'a member still reads their own scan, and only that'
);

-- Signed in as a role without a member behind it, as an Auth user whose account was deleted.
reset role;
select set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
set local role authenticated;
select is(pg_temp.visits_of('pgtap-visits-past'), null, 'without a member row there is no number');

select * from finish();
rollback;
