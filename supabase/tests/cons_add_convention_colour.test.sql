-- pgTAP tests for the colour of a convention (migration add_convention_colour): a new convention is plum unless Cons
-- picks another, a colour outside the set is refused, Cons picks and changes it and a member without Cons does not, and
-- my_badges() and my_next_con() give the colour of the con's convention, plum for a con without one, still only to a
-- signed-in member. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(13);

-- ---------------------------------------------------------------------------------------------------
-- Test people, conventions, cons and scans, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('colour_member');
select pg_temp.make_member('colour_cons', 'event_manager');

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

-- Every con gets its edition row by itself; these link two of them to the convention. Losse con stays without one.
update public.con_editions
set convention_id = (select id from public.conventions where name = 'Heroes Made in Asia pgtap')
where event_id in (pg_temp.event_id('pgtap-colour-hmia'), pg_temp.event_id('pgtap-colour-next'));

insert into public.scans (event_id, member_id, scanned_at, is_first_visit)
values
	(pg_temp.event_id('pgtap-colour-hmia'), pg_temp.member_id('colour_member'), now() - interval '2398 hours', true),
	(pg_temp.event_id('pgtap-colour-loose'), pg_temp.member_id('colour_member'), now() - interval '1198 hours', false);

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
