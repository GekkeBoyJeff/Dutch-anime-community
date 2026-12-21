-- pgTAP tests for the migration name_cons_people_for_staff: which names cons_people() gives a member without Cons. The
-- staff of an edition and the event team get who keeps the contact with a convention they may read and who changed a
-- part of its Informatie, which they read whole (migration let_the_staff_read_all_information); nobody gets a random
-- member, a member among the con's contacts, or the people of a convention the caller is not on. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- Test people, cons and conventions, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e3000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-cons-staff-names-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

-- The first three sign in: someone on the staff of convention A's edition, a yakuza (the event team, without Cons) and
-- a member with neither. The others are only named: who keeps the contact with A and with B, who changed a part of A
-- for the staff, a part of A only Cons reads and a part of B for the staff, a member of DAC among A's contacts, and a
-- member nothing points at.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, discord_avatar_url)
select '7300000000000000' || lpad(person.number::text, 2, '0'),
	case when person.number <= 3 then ('e3000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid end,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank,
	'https://example.com/' || person.handle || '.png'
from (
	values
		(1, 'sn_staff', 'stand_staff'),
		(2, 'sn_yakuza', 'yakuza'),
		(3, 'sn_member', 'member'),
		(4, 'sn_keeper_a', 'event_manager'),
		(5, 'sn_updater_a', 'event_manager'),
		(6, 'sn_cons_updater_a', 'event_manager'),
		(7, 'sn_contact_a', 'member'),
		(8, 'sn_keeper_b', 'event_manager'),
		(9, 'sn_updater_b', 'event_manager'),
		(10, 'sn_random', 'member')
) as person (number, handle, rank);

-- Whoever signs in here has no Cons, whatever the access matrix gives these ranks today.
update public.module_access set access = 'none' where rank in ('member', 'stand_staff', 'yakuza') and module = 'cons';

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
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

-- One con each for conventions A and B.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select seeded.slug, 'con', 'published', seeded.name, now() + seeded.offset_days * interval '1 day',
	now() + seeded.offset_days * interval '1 day' + interval '8 hours', 'Jaarbeurs Utrecht'
from (
	values
		('pgtap-staff-names-a', 'Con A', 30),
		('pgtap-staff-names-b', 'Con B', 60)
) as seeded (slug, name, offset_days);

insert into public.conventions (name, short_name, has_stand, has_events, place, contact_member_id)
values
	('Con A staff names', 'CA', true, false, 'Jaarbeurs Utrecht', pg_temp.member_id('sn_keeper_a')),
	('Con B staff names', 'CB', false, true, 'World Forum, Den Haag', pg_temp.member_id('sn_keeper_b'));

update public.con_editions set convention_id = pg_temp.convention_id('Con A staff names')
where event_id = pg_temp.event_id('pgtap-staff-names-a');

update public.con_editions set convention_id = pg_temp.convention_id('Con B staff names')
where event_id = pg_temp.event_id('pgtap-staff-names-b');

insert into public.staff (event_id, member_id)
values (pg_temp.event_id('pgtap-staff-names-a'), pg_temp.member_id('sn_staff'));

insert into public.convention_practical_parts (convention_id, position, title, updated_by)
values
	(pg_temp.convention_id('Con A staff names'), 1, 'Parkeren en ov', pg_temp.member_id('sn_updater_a')),
	(pg_temp.convention_id('Con A staff names'), 2, 'De stand', pg_temp.member_id('sn_cons_updater_a')),
	(pg_temp.convention_id('Con B staff names'), 1, 'Opbouw en afbouw', pg_temp.member_id('sn_updater_b'));

insert into public.convention_contacts (convention_id, member_id, role)
values (pg_temp.convention_id('Con A staff names'), pg_temp.member_id('sn_contact_a'), 'Panels en facturen');

-- Every test person's id, to ask cons_people() about all of them at once.
create function pg_temp.test_people()
returns bigint[]
language sql
security definer
as $$
	select array_agg(id) from public.members where discord_handle like 'sn\_%';
$$;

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
-- The staff of an edition
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sn_staff');
select results_eq(
	$$
		select name, avatar_url
		from public.cons_people(array[pg_temp.member_id('sn_keeper_a'), pg_temp.member_id('sn_updater_a')])
		order by name
	$$,
	$$ values ('Name Surname 4', 'https://example.com/sn_keeper_a.png'), ('Name Surname 5', 'https://example.com/sn_updater_a.png') $$,
	'the staff of an edition get the name and photo of who keeps the contact and of who changed a part'
);
select is_empty(
	$$ select * from public.cons_people(array[pg_temp.member_id('sn_random')]) $$,
	'the staff do not get a member nothing points at'
);
select results_eq(
	$$ select name from public.cons_people(array[pg_temp.member_id('sn_cons_updater_a')]) $$,
	$$ values ('Name Surname 6') $$,
	'the staff get who changed any part, now that they read every part'
);
select is_empty(
	$$ select * from public.cons_people(array[pg_temp.member_id('sn_contact_a')]) $$,
	'the staff do not get a member of DAC among the con''s contacts'
);
select is_empty(
	$$ select * from public.cons_people(array[pg_temp.member_id('sn_keeper_b'), pg_temp.member_id('sn_updater_b')]) $$,
	'the staff do not get the people of a convention they are not on'
);


-- ---------------------------------------------------------------------------------------------------
-- The event team without Cons, and a member with neither
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sn_yakuza');
select results_eq(
	$$ select name from public.cons_people(pg_temp.test_people()) order by name $$,
	$$ values ('Name Surname 4'), ('Name Surname 5'), ('Name Surname 6'), ('Name Surname 8'), ('Name Surname 9') $$,
	'the event team gets who keeps the contact and who changed a part, of every convention, and no one else'
);

select pg_temp.sign_in('sn_member');
select is_empty(
	$$ select * from public.cons_people(pg_temp.test_people()) $$,
	'a member without Cons, the event team or a con of their own gets no name'
);


-- ---------------------------------------------------------------------------------------------------
-- Cons still gets every name it asks for
-- ---------------------------------------------------------------------------------------------------

reset role;
update public.module_access set access = 'read' where rank = 'member' and module = 'cons';

select pg_temp.sign_in('sn_member');
select is(
	(select count(*)::int from public.cons_people(pg_temp.test_people())),
	10,
	'read access to Cons gives the name of every member asked for'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call it
-- ---------------------------------------------------------------------------------------------------

reset role;

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.cons_people(bigint[])', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'replacing the function keeps it for a signed-in member only'
);

select * from finish();

rollback;
