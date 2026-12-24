-- pgTAP tests for the migration count_convention_editions: the numbers convention_edition_numbers() gives per edition
-- of a convention (its staff, the members scanned there once per day, its costs or none), which editions it counts, who
-- gets them, and who may call it. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(6);

-- ---------------------------------------------------------------------------------------------------
-- Test people, cons and conventions, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

-- The manager has Cons and Evenementen; the reader reads Cons through the treasurer role, whose Cons cell is set to
-- read here and whose Evenementen cell to none; the yakuza has no Cons. The visitors are scanned, the helper is staff.
select pg_temp.make_member('en_manager', 'event_manager');
select pg_temp.make_member('en_reader', internal_role => 'treasurer');
select pg_temp.make_member('en_yakuza', 'yakuza');
select pg_temp.make_member('en_visitor_one');
select pg_temp.make_member('en_visitor_two');
select pg_temp.make_member('en_helper', 'stand_staff');

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';
update public.module_access set access = 'none' where internal_role = 'treasurer' and module = 'events';

-- Convention A has an edition that is over, one still to come and a draft; convention B has one edition of its own.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select seeded.slug, 'con', seeded.status::public.event_status, seeded.name, now() + seeded.offset_days * interval '1 day',
	now() + seeded.offset_days * interval '1 day' + interval '1 day 8 hours', 'Jaarbeurs Utrecht'
from (
	values
		('pgtap-numbers-a-past', 'published', 'Con A zomer', -30),
		('pgtap-numbers-a-next', 'published', 'Con A winter', 60),
		('pgtap-numbers-a-draft', 'concept', 'Con A lente', 200),
		('pgtap-numbers-b', 'published', 'Con B', -60)
) as seeded (slug, status, name, offset_days);

insert into public.conventions (name, short_name, has_stand, has_events, place)
values
	('Con A pgtap numbers', 'CA', true, false, 'Jaarbeurs Utrecht'),
	('Con B pgtap numbers', 'CB', false, true, 'World Forum, Den Haag');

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

update public.con_editions set convention_id = pg_temp.convention_id('Con A pgtap numbers')
where event_id in (
	pg_temp.event_id('pgtap-numbers-a-past'),
	pg_temp.event_id('pgtap-numbers-a-next'),
	pg_temp.event_id('pgtap-numbers-a-draft')
);

update public.con_editions set convention_id = pg_temp.convention_id('Con B pgtap numbers')
where event_id = pg_temp.event_id('pgtap-numbers-b');

-- The edition that is over: two members and someone without an account on its staff; the first visitor scanned on both
-- of its days, the second on its first day only; two costs. The edition to come: one on its staff, nothing else.
-- Convention B's edition: staff, a scan and a cost that must not count for A.
insert into public.staff (event_id, member_id, name)
values
	(pg_temp.event_id('pgtap-numbers-a-past'), pg_temp.member_id('en_helper'), null),
	(pg_temp.event_id('pgtap-numbers-a-past'), pg_temp.member_id('en_manager'), null),
	(pg_temp.event_id('pgtap-numbers-a-past'), null, 'Name Surname'),
	(pg_temp.event_id('pgtap-numbers-a-next'), pg_temp.member_id('en_helper'), null),
	(pg_temp.event_id('pgtap-numbers-b'), pg_temp.member_id('en_helper'), null);

insert into public.scans (event_id, member_id, is_first_visit, scanned_at)
values
	(pg_temp.event_id('pgtap-numbers-a-past'), pg_temp.member_id('en_visitor_one'), true, now() - interval '30 days'),
	(pg_temp.event_id('pgtap-numbers-a-past'), pg_temp.member_id('en_visitor_one'), false, now() - interval '29 days'),
	(pg_temp.event_id('pgtap-numbers-a-past'), pg_temp.member_id('en_visitor_two'), true, now() - interval '30 days'),
	(pg_temp.event_id('pgtap-numbers-b'), pg_temp.member_id('en_visitor_two'), false, now() - interval '60 days');

insert into public.costs (event_id, description, category, amount_cents, spent_on, paid_with)
values
	(pg_temp.event_id('pgtap-numbers-a-past'), 'Standhuur pgtap', 'stand_rent', 30000, current_date, 'dac_account'),
	(pg_temp.event_id('pgtap-numbers-a-past'), 'Printwerk pgtap', 'print', 24500, current_date, 'dac_account'),
	(pg_temp.event_id('pgtap-numbers-b'), 'Standhuur pgtap', 'stand_rent', 9900, current_date, 'dac_account');


-- ---------------------------------------------------------------------------------------------------
-- The numbers per edition
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('en_manager');
select results_eq(
	format(
		$$
			select event_id, staff_count, scanned_members, costs_cents
			from public.convention_edition_numbers(%s)
			order by event_id
		$$,
		pg_temp.convention_id('Con A pgtap numbers')
	),
	format(
		$$ values (%s::bigint, 3, 3, 54500::bigint), (%s::bigint, 1, 0, null::bigint), (%s::bigint, 0, 0, null::bigint) $$,
		pg_temp.event_id('pgtap-numbers-a-past'),
		pg_temp.event_id('pgtap-numbers-a-next'),
		pg_temp.event_id('pgtap-numbers-a-draft')
	),
	'per edition of the convention: its whole staff, each member scanned once per day (twice over two days), the sum of its costs, and no costs as none; nothing of another convention'
);

select is(
	(
		select scanned_members
		from public.convention_edition_numbers(pg_temp.convention_id('Con B pgtap numbers'))
	),
	1,
	'another convention gets only its own scans'
);


-- ---------------------------------------------------------------------------------------------------
-- Who gets them
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('en_reader');
select results_eq(
	format(
		$$
			select event_id, staff_count, costs_cents
			from public.convention_edition_numbers(%s)
			order by event_id
		$$,
		pg_temp.convention_id('Con A pgtap numbers')
	),
	format(
		$$ values (%s::bigint, 3, 54500::bigint), (%s::bigint, 1, null::bigint) $$,
		pg_temp.event_id('pgtap-numbers-a-past'),
		pg_temp.event_id('pgtap-numbers-a-next')
	),
	'read access to Cons is enough for the numbers, also without Evenementen or Geld; a draft it may not see is left out'
);

select pg_temp.sign_in('en_yakuza');
select is_empty(
	format('select * from public.convention_edition_numbers(%s)', pg_temp.convention_id('Con A pgtap numbers')),
	'without Cons there are no numbers'
);

select pg_temp.sign_in('en_helper');
select is_empty(
	format('select * from public.convention_edition_numbers(%s)', pg_temp.convention_id('Con A pgtap numbers')),
	'the staff of an edition gets no numbers either'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call it
-- ---------------------------------------------------------------------------------------------------

reset role;

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.convention_edition_numbers(bigint)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'only a signed-in member calls convention_edition_numbers'
);

select * from finish();

rollback;
