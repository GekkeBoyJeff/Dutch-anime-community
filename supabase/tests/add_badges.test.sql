-- pgTAP tests for badges (migration add_badges): my_badges() gives the signed-in member one badge per con where their
-- card was scanned, with the name and short name of its convention or the con's own name, and never a meetup, another
-- member's scan or a scan that lost its member; my_next_con() gives the first published con that is not over and where
-- they have no badge yet; anon may call neither; a convention's short name is required, from 1 to 12 characters, and only Cons
-- sets it. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(19);

-- ---------------------------------------------------------------------------------------------------
-- Test people, conventions, cons and scans, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d8000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-badges-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('68000000000000001', 'd8000000-0000-4000-8000-000000000001', 'Badge Member', 'badge_member', 'member'),
	('68000000000000002', 'd8000000-0000-4000-8000-000000000002', 'Other Member', 'badge_other', 'member'),
	('68000000000000003', 'd8000000-0000-4000-8000-000000000003', 'Cons Manager', 'badge_cons', 'event_manager');

insert into public.conventions (name, short_name, has_stand, has_events, place)
values
	('Dutch Comic Con pgtap', 'DCC', true, false, 'Jaarbeurs Utrecht'),
	('Heroes Made in Asia pgtap', 'HMIA', true, false, 'Breda');

-- The cons and meetups, each starting the given number of hours from now and lasting eight hours, or until the given
-- end.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select seeded.slug, seeded.kind::public.event_kind, seeded.status::public.event_status, seeded.name,
	now() + seeded.start_hours * interval '1 hour', now() + seeded.end_hours * interval '1 hour', seeded.place
from (
	values
		('pgtap-badges-dcc-winter', 'con', 'published', 'Dutch Comic Con winter', -9600, -9568, 'Jaarbeurs Utrecht'),
		('pgtap-badges-hmia', 'con', 'published', 'Heroes Made in Asia', -2400, -2392, 'Breda'),
		('pgtap-badges-loose', 'con', 'published', 'Losse con', -1200, -1192, 'Ahoy'),
		('pgtap-badges-forgotten', 'con', 'published', 'Vergeten con', -720, -712, 'Ahoy'),
		('pgtap-badges-other', 'con', 'published', 'Andere con', -480, -472, 'Ahoy'),
		('pgtap-badges-meetup', 'meetup', 'published', 'Spelletjesmiddag', -240, -232, 'Den Haag'),
		('pgtap-badges-ongoing', 'con', 'published', 'Dutch Comic Con zomer', -2, 6, 'Jaarbeurs Utrecht'),
		('pgtap-badges-draft', 'con', 'concept', 'Concept con', 24, 32, 'Ahoy'),
		('pgtap-badges-meetup-next', 'meetup', 'published', 'Volgende meetup', 24, 32, 'Den Haag'),
		('pgtap-badges-next', 'con', 'published', 'Dutch Comic Con najaar', 48, 80, 'Jaarbeurs Utrecht'),
		('pgtap-badges-later', 'con', 'published', 'Heroes Made in Asia later', 720, 728, 'Breda')
) as seeded (slug, kind, status, name, start_hours, end_hours, place);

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

-- The date in the Netherlands of a moment, as scans.scanned_on keeps it.
create function pg_temp.dutch_day(moment timestamptz)
returns date
language sql
as $$
	select (moment at time zone 'Europe/Amsterdam')::date;
$$;

-- Every con gets its edition row by itself; these link the editions to their conventions. Losse con and the others
-- stay without one.
update public.con_editions
set convention_id = (select id from public.conventions where name = 'Dutch Comic Con pgtap')
where event_id in (
	pg_temp.event_id('pgtap-badges-dcc-winter'),
	pg_temp.event_id('pgtap-badges-ongoing'),
	pg_temp.event_id('pgtap-badges-next')
);

update public.con_editions
set convention_id = (select id from public.conventions where name = 'Heroes Made in Asia pgtap')
where event_id in (pg_temp.event_id('pgtap-badges-hmia'), pg_temp.event_id('pgtap-badges-later'));

-- The member's card was scanned on both days of Dutch Comic Con winter, at three more cons, at a con whose scan lost
-- its member, and at a meetup; the other member's only at Andere con.
insert into public.scans (event_id, member_id, scanned_at, is_first_visit)
values
	(pg_temp.event_id('pgtap-badges-dcc-winter'), pg_temp.member_id('badge_member'), now() - interval '9598 hours', true),
	(pg_temp.event_id('pgtap-badges-dcc-winter'), pg_temp.member_id('badge_member'), now() - interval '9574 hours', false),
	(pg_temp.event_id('pgtap-badges-hmia'), pg_temp.member_id('badge_member'), now() - interval '2398 hours', false),
	(pg_temp.event_id('pgtap-badges-loose'), pg_temp.member_id('badge_member'), now() - interval '1198 hours', false),
	(pg_temp.event_id('pgtap-badges-forgotten'), pg_temp.member_id('badge_member'), now() - interval '718 hours', false),
	(pg_temp.event_id('pgtap-badges-meetup'), pg_temp.member_id('badge_member'), now() - interval '238 hours', false),
	(pg_temp.event_id('pgtap-badges-ongoing'), pg_temp.member_id('badge_member'), now() - interval '1 hour', false),
	(pg_temp.event_id('pgtap-badges-other'), pg_temp.member_id('badge_other'), now() - interval '478 hours', true);

-- As the cleaning of old personal data does after two years.
update public.scans set member_id = null where event_id = pg_temp.event_id('pgtap-badges-forgotten');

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
-- The member's badges
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('badge_member');

select results_eq(
	$$ select event_name, convention_name, short_name, scanned_on from public.my_badges() $$,
	$$
		values
			('Dutch Comic Con zomer', 'Dutch Comic Con pgtap', 'DCC', pg_temp.dutch_day(now() - interval '1 hour')),
			('Losse con', 'Losse con', 'Losse con', pg_temp.dutch_day(now() - interval '1198 hours')),
			('Heroes Made in Asia', 'Heroes Made in Asia pgtap', 'HMIA', pg_temp.dutch_day(now() - interval '2398 hours')),
			('Dutch Comic Con winter', 'Dutch Comic Con pgtap', 'DCC', pg_temp.dutch_day(now() - interval '9598 hours'))
	$$,
	'one badge per con where the card was scanned, newest first, with the names of its convention or the con''s own name'
);
select results_eq(
	$$ select scanned_on from public.my_badges() where event_name = 'Dutch Comic Con winter' $$,
	$$ values (pg_temp.dutch_day(now() - interval '9598 hours')) $$,
	'two scans on two days of one con give one badge, dated the first day'
);
select is_empty(
	$$ select * from public.my_badges() where event_name = 'Spelletjesmiddag' $$,
	'a scan at a meetup gives no badge'
);
select is_empty(
	$$ select * from public.my_badges() where event_name = 'Vergeten con' $$,
	'a scan that lost its member gives no badge'
);
select is_empty(
	$$ select * from public.my_badges() where event_name = 'Andere con' $$,
	'another member''s scan gives no badge'
);

select pg_temp.sign_in('badge_other');
select results_eq(
	$$ select event_name, convention_name, short_name from public.my_badges() $$,
	$$ values ('Andere con', 'Andere con', 'Andere con') $$,
	'each member gets only their own badges'
);


-- ---------------------------------------------------------------------------------------------------
-- The next chance
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('badge_member');
select results_eq(
	$$ select event_id, event_name, convention_name, short_name, starts_at, ends_at, place from public.my_next_con() $$,
	$$
		select id, name, 'Dutch Comic Con pgtap'::text, 'DCC'::text, starts_at, ends_at, place
		from public.events
		where slug = 'pgtap-badges-next'
	$$,
	'the next con skips a draft, a con that is over, a meetup and the con of today where the member was scanned already'
);

select pg_temp.sign_in('badge_other');
select results_eq(
	$$ select event_name, short_name from public.my_next_con() $$,
	$$ values ('Dutch Comic Con zomer', 'DCC') $$,
	'a con that is on today is the next chance until it ends, for whoever was not scanned there yet'
);

select pg_temp.sign_out();

select ok(not has_function_privilege('anon', 'public.my_badges()', 'execute'), 'anon cannot ask for badges');
select ok(not has_function_privilege('anon', 'public.my_next_con()', 'execute'), 'anon cannot ask for the next con');
select ok(has_function_privilege('authenticated', 'public.my_badges()', 'execute'), 'a signed-in member asks for their badges');
select ok(has_function_privilege('authenticated', 'public.my_next_con()', 'execute'), 'a signed-in member asks for the next con');


-- ---------------------------------------------------------------------------------------------------
-- The short name of a convention
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('badge_cons');
select throws_ok(
	$$ insert into public.conventions (name, has_stand, has_events, place) values ('Elfia pgtap', false, true, 'Haarzuilens') $$,
	'23502',
	null,
	'a convention needs a short name'
);
select throws_ok(
	$$ update public.conventions set short_name = '' where name = 'Dutch Comic Con pgtap' $$,
	'23514',
	null,
	'an empty short name is refused'
);
select throws_ok(
	$$ update public.conventions set short_name = '   ' where name = 'Dutch Comic Con pgtap' $$,
	'23514',
	null,
	'a short name of only spaces is refused'
);
select throws_ok(
	$$ update public.conventions set short_name = 'ABCDEFGHIJKLM' where name = 'Dutch Comic Con pgtap' $$,
	'23514',
	null,
	'a short name of 13 characters is refused'
);
select lives_ok(
	$$ update public.conventions set short_name = 'ABCDEFGHIJKL' where name = 'Dutch Comic Con pgtap' $$,
	'Cons sets a short name of 12 characters'
);

select pg_temp.sign_in('badge_member');
select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Elfia pgtap', 'Elfia', false, true, 'Haarzuilens') $$,
	'42501',
	null,
	'a member without Cons makes no convention'
);
select is(
	pg_temp.rows_changed('update public.conventions set short_name = ''X'''),
	0,
	'nor changes a short name'
);

select pg_temp.sign_out();

select * from finish();
rollback;
