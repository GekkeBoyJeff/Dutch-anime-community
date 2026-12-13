-- pgTAP tests for the migration create_convention_edition: what create_convention_edition() takes over from the
-- edition it is given and what starts empty, the link to that edition's convention, the days and their blocks (also
-- fewer than the source has, and the most it allows), the refusals (a taken address, days that run backwards or too
-- long, a source without days, a con that is no edition of a convention, no edit access to Evenementen) and who may
-- call it. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(16);

-- ---------------------------------------------------------------------------------------------------
-- Test people, cons and conventions, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e6000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-new-edition-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

-- The manager has Cons and Evenementen; the Cons editor has Cons through the treasurer role, whose Cons cell is set to
-- edit here, but only reads Evenementen; the helper is on the staff of the latest edition.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7600000000000000' || person.number,
	('e6000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ne_manager', 'event_manager'),
		(2, 'ne_cons_editor', 'member'),
		(3, 'ne_helper', 'stand_staff')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer' from public.members where discord_handle = 'ne_cons_editor';

update public.module_access set access = 'edit' where internal_role = 'treasurer' and module = 'cons';

-- Convention A has an older edition, its latest one and a draft without days; one con belongs to no convention.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-ne-older', 'con', 'published', 'Con A pgtap Winter 2025', '2025-12-13 09:00 Europe/Amsterdam', '2025-12-14 17:00 Europe/Amsterdam', 'Ahoy, Rotterdam'),
	('pgtap-ne-latest', 'con', 'published', 'Con A pgtap Zomer 2027', '2027-06-12 10:00 Europe/Amsterdam', '2027-06-13 17:00 Europe/Amsterdam', 'Jaarbeurs Utrecht'),
	('pgtap-ne-no-days', 'con', 'concept', 'Con A pgtap Winter 2027', '2027-12-11 10:00 Europe/Amsterdam', null, null),
	('pgtap-ne-unlinked', 'con', 'published', 'Losse con pgtap', '2027-04-03 10:00 Europe/Amsterdam', '2027-04-03 17:00 Europe/Amsterdam', 'Ahoy, Rotterdam');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, '2027-04-03', '10:00', '17:00' from public.events where slug = 'pgtap-ne-unlinked';

insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Con A pgtap new edition', 'CA', true, false, 'Jaarbeurs, Utrecht');

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = event_slug;
$$;

create function pg_temp.convention_id(convention_name text)
returns bigint
language sql
security definer
as $$
	select id from public.conventions where name = convention_name;
$$;

-- The older edition has settings of its own, so only those of the edition given are taken over.
update public.con_editions
set convention_id = pg_temp.convention_id('Con A pgtap new edition'),
	stand = 'A1',
	block_minutes = 120
where event_id = pg_temp.event_id('pgtap-ne-older');

update public.con_editions
set convention_id = pg_temp.convention_id('Con A pgtap new edition')
where event_id = pg_temp.event_id('pgtap-ne-no-days');

update public.con_editions
set convention_id = pg_temp.convention_id('Con A pgtap new edition'),
	stand = 'F12',
	staff_entrance = 'Hal 7 noord',
	needs_con_ticket = true,
	ticket_url = 'example.com/tickets',
	block_minutes = 90,
	min_per_block = 2,
	max_per_block = 5,
	signup_closes_at = '2027-06-01 23:59 Europe/Amsterdam',
	setup_at = '2027-06-12 08:00 Europe/Amsterdam'
where event_id = pg_temp.event_id('pgtap-ne-latest');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
values
	(pg_temp.event_id('pgtap-ne-older'), '2025-12-13', '09:00', '19:00'),
	(pg_temp.event_id('pgtap-ne-latest'), '2027-06-12', '10:00', '18:00'),
	(pg_temp.event_id('pgtap-ne-latest'), '2027-06-13', '10:00', '17:00');

-- The latest edition has staff, a thing to bring and a programme, none of which the new edition takes over.
insert into public.staff (event_id, member_id)
select pg_temp.event_id('pgtap-ne-latest'), id from public.members where discord_handle = 'ne_helper';

insert into public.packing_list (event_id, name, staff_id)
select pg_temp.event_id('pgtap-ne-latest'), 'Banner', id from public.staff where event_id = pg_temp.event_id('pgtap-ne-latest');

insert into public.programme_items (event_id, starts_at, title)
values (pg_temp.event_id('pgtap-ne-latest'), '14:00', 'Cosplay-quiz');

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
-- A new edition of three days, from the latest edition of two
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ne_manager');
select lives_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Winter 2027', 'pgtap-ne-new', '2027-12-10', '2027-12-12') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'the event team makes a new edition of a convention from one of its editions'
);

reset role;

select results_eq(
	$$
		select kind::text, status::text, name, place, starts_at, ends_at
		from public.events
		where slug = 'pgtap-ne-new'
	$$,
	$$
		values (
			'con',
			'concept',
			'Con A pgtap Winter 2027',
			'Jaarbeurs Utrecht',
			'2027-12-10 10:00 Europe/Amsterdam'::timestamptz,
			'2027-12-12 17:00 Europe/Amsterdam'::timestamptz
		)
	$$,
	'it is a con as a draft, at the source''s place, from its first opening to its last closing in Dutch time'
);

select results_eq(
	format(
		$$
			select convention_id, stand, staff_entrance, needs_con_ticket, ticket_url, block_minutes, min_per_block,
				max_per_block, signup_closes_at, setup_at
			from public.con_editions
			where event_id = %s
		$$,
		pg_temp.event_id('pgtap-ne-new')
	),
	format(
		$$ values (%s::bigint, 'F12', 'Hal 7 noord', true, 'example.com/tickets', 90, 2, 5, null::timestamptz, null::timestamptz) $$,
		pg_temp.convention_id('Con A pgtap new edition')
	),
	'it is linked to the source''s convention and takes over its stand, entrance, con ticket and blocks, not its moments'
);

select results_eq(
	format(
		$$ select day, opens_at, closes_at from public.con_edition_days where event_id = %s order by day $$,
		pg_temp.event_id('pgtap-ne-new')
	),
	$$
		values
			('2027-12-10'::date, '10:00'::time, '18:00'::time),
			('2027-12-11'::date, '10:00'::time, '17:00'::time),
			('2027-12-12'::date, '10:00'::time, '17:00'::time)
	$$,
	'each day takes the hours of the source''s day in the same place, a further day those of its last day'
);

select is(
	(
		select count(*)::integer
		from public.blocks
		join public.con_edition_days as day on day.id = blocks.day_id
		where day.event_id = pg_temp.event_id('pgtap-ne-new')
	),
	16,
	'every day has its blocks of 90 minutes: 6 on the first day, 5 on each other'
);

select results_eq(
	format(
		$$
			select
				(select count(*)::integer from public.staff where event_id = %1$s),
				(select count(*)::integer from public.packing_list where event_id = %1$s),
				(select count(*)::integer from public.programme_items where event_id = %1$s),
				(select count(*)::integer from public.signups where event_id = %1$s)
		$$,
		pg_temp.event_id('pgtap-ne-new')
	),
	$$ values (0, 0, 0, 0) $$,
	'its staff, and so its roster, its packing list, programme and sign-ups start empty'
);


-- ---------------------------------------------------------------------------------------------------
-- Fewer days than the source, and the most it allows
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ne_manager');
select lives_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Lente 2028', 'pgtap-ne-short', '2028-03-04', '2028-03-04') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'a new edition may have fewer days than its source'
);

select lives_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Zomer 2028', 'pgtap-ne-week', '2028-06-05', '2028-06-11') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'a new edition of exactly 7 days is made'
);

reset role;

select results_eq(
	$$
		select event.slug, event.ends_at, count(day.id)::integer
		from public.events as event
		join public.con_edition_days as day on day.event_id = event.id
		where event.slug in ('pgtap-ne-short', 'pgtap-ne-week')
		group by event.slug, event.ends_at
		order by event.slug
	$$,
	$$
		values
			('pgtap-ne-short', '2028-03-04 18:00 Europe/Amsterdam'::timestamptz, 1),
			('pgtap-ne-week', '2028-06-11 17:00 Europe/Amsterdam'::timestamptz, 7)
	$$,
	'one day ends at the closing of the source''s first day; seven days end at the closing of its last day'
);


-- ---------------------------------------------------------------------------------------------------
-- What it refuses
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ne_manager');
select throws_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Winter 2027', 'pgtap-ne-new', '2028-12-09', '2028-12-10') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'23505',
	null,
	'an address that is taken is refused, so the browser tries the next one'
);

select throws_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Zomer 2028', 'pgtap-ne-backwards', '2028-06-11', '2028-06-10') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'23514',
	null,
	'a last day before the first is refused'
);

select throws_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Zomer 2028', 'pgtap-ne-long', '2028-06-10', '2028-06-17') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'23514',
	null,
	'more than 7 days is refused'
);

select throws_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Winter 2028', 'pgtap-ne-from-draft', '2028-12-09', '2028-12-10') $$,
		pg_temp.event_id('pgtap-ne-no-days')
	),
	'23514',
	'create_convention_edition: the source edition has no days',
	'a source without days, so without opening hours to take over, is refused with its own error'
);

select throws_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Losse con pgtap 2028', 'pgtap-ne-loose', '2028-04-01', '2028-04-01') $$,
		pg_temp.event_id('pgtap-ne-unlinked')
	),
	'P0002',
	null,
	'a con that is no edition of a convention is refused'
);

select pg_temp.sign_in('ne_cons_editor');
select throws_ok(
	format(
		$$ select public.create_convention_edition(%s, 'Con A pgtap Zomer 2028', 'pgtap-ne-cons-only', '2028-06-10', '2028-06-11') $$,
		pg_temp.event_id('pgtap-ne-latest')
	),
	'42501',
	null,
	'Cons without edit access to Evenementen makes no edition'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call it
-- ---------------------------------------------------------------------------------------------------

reset role;

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.create_convention_edition(bigint, text, text, date, date)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'only a signed-in member calls create_convention_edition'
);

select * from finish();

rollback;
