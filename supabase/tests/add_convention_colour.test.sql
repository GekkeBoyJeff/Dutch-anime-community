-- pgTAP tests for the colour of a convention (migration add_convention_colour): a new convention is plum unless Cons
-- picks another, a colour outside the set is refused, Cons picks and changes it and a member without Cons does not, and
-- my_badges() and my_next_con() give the colour of the con's convention, plum for a con without one, still only to a
-- signed-in member. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(13);

-- ---------------------------------------------------------------------------------------------------
-- Test people, conventions, cons and scans, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d9000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-colour-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('69000000000000001', 'd9000000-0000-4000-8000-000000000001', 'Colour Member', 'colour_member', 'member'),
	('69000000000000002', 'd9000000-0000-4000-8000-000000000002', 'Colour Cons', 'colour_cons', 'event_manager');

insert into public.conventions (name, short_name, has_stand, has_events, place, colour)
values ('Heroes Made in Asia pgtap', 'HMIA', true, false, 'Breda', 'red');

-- The cons, each starting the given number of hours from now and lasting eight hours.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select seeded.slug, 'con'::public.event_kind, 'published'::public.event_status, seeded.name,
	now() + seeded.start_hours * interval '1 hour', now() + (seeded.start_hours + 8) * interval '1 hour', 'Breda'
from (
	values
		('pgtap-colour-hmia', 'Heroes Made in Asia', -2400),
		('pgtap-colour-loose', 'Losse con', -1200),
		('pgtap-colour-next', 'Heroes Made in Asia later', 48)
) as seeded (slug, name, start_hours);

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
as $$
	select id from public.members where discord_handle = handle;
$$;

-- Every con gets its edition row by itself; these link two of them to the convention. Losse con stays without one.
update public.con_editions
set convention_id = (select id from public.conventions where name = 'Heroes Made in Asia pgtap')
where event_id in (pg_temp.event_id('pgtap-colour-hmia'), pg_temp.event_id('pgtap-colour-next'));

insert into public.scans (event_id, member_id, scanned_at, is_first_visit)
values
	(pg_temp.event_id('pgtap-colour-hmia'), pg_temp.member_id('colour_member'), now() - interval '2398 hours', true),
	(pg_temp.event_id('pgtap-colour-loose'), pg_temp.member_id('colour_member'), now() - interval '1198 hours', false);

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

-- Runs an update as whoever is signed in, and says how many rows it changed: RLS hides a row instead of refusing it.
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
-- The colour of a convention
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('colour_cons');

select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Elfia pgtap', 'EL', false, true, 'Haarzuilens') $$,
	'Cons makes a convention without picking a colour'
);
select is(
	(select colour from public.conventions where name = 'Elfia pgtap'),
	'plum'::public.convention_colour,
	'a convention without a picked colour is plum'
);
select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place, colour) values ('Castlefest pgtap', 'CF', false, true, 'Lisse', 'teal') $$,
	'Cons picks the colour of a new convention'
);
select is(
	pg_temp.rows_changed('update public.conventions set colour = ''green'' where name = ''Elfia pgtap'''),
	1,
	'Cons changes the colour of a convention'
);
select throws_ok(
	$$ update public.conventions set colour = 'pink' where name = 'Elfia pgtap' $$,
	'22P02',
	null,
	'a colour outside the set is refused'
);
select throws_ok(
	$$ update public.conventions set colour = null where name = 'Elfia pgtap' $$,
	'23502',
	null,
	'a convention always has a colour'
);

select pg_temp.sign_in('colour_member');
select is(
	pg_temp.rows_changed('update public.conventions set colour = ''plum'''),
	0,
	'a member without Cons changes no colour'
);


-- ---------------------------------------------------------------------------------------------------
-- The colour of a badge
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select event_name, colour from public.my_badges() $$,
	$$
		values
			('Losse con', 'plum'::public.convention_colour),
			('Heroes Made in Asia', 'red'::public.convention_colour)
	$$,
	'a badge has the colour of its convention, and plum for a con without one'
);
select results_eq(
	$$ select event_name, short_name, colour from public.my_next_con() $$,
	$$ values ('Heroes Made in Asia later', 'HMIA', 'red'::public.convention_colour) $$,
	'the next con has the colour of its convention'
);

select pg_temp.sign_out();

select ok(not has_function_privilege('anon', 'public.my_badges()', 'execute'), 'anon still cannot ask for badges');
select ok(not has_function_privilege('anon', 'public.my_next_con()', 'execute'), 'anon still cannot ask for the next con');
select ok(has_function_privilege('authenticated', 'public.my_badges()', 'execute'), 'a signed-in member still asks for their badges');
select ok(has_function_privilege('authenticated', 'public.my_next_con()', 'execute'), 'a signed-in member still asks for the next con');

select * from finish();
rollback;
