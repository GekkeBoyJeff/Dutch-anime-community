-- pgTAP tests for the migration set_convention_practical: Cons with edit access saves the address and the parts of a
-- convention's Praktisch at once (new, changed, removed and in order), an unchanged part keeps who changed it last, a
-- part of another convention is left alone, Cons with read access and the staff of an edition are refused with nothing
-- written, a save the table refuses writes nothing, and who may call it. Everything runs in one transaction that is
-- rolled back at the end.

begin;

select plan(15);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a con and two conventions, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e3000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-practical-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

-- The manager and the editor change Cons, the reader only reads it (through the treasurer role, whose Cons cell is set
-- to read here), and the staff member stands at an edition of convention A.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7300000000000000' || person.number,
	('e3000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'sp_manager', 'event_manager'),
		(2, 'sp_editor', 'member'),
		(3, 'sp_reader', 'member'),
		(4, 'sp_staff', 'stand_staff')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select member.id, given.internal_role::public.internal_role
from (values ('sp_editor', 'editor'), ('sp_reader', 'treasurer')) as given (handle, internal_role)
join public.members as member on member.discord_handle = given.handle;

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

insert into public.conventions (name, short_name, has_stand, has_events, place, address)
values
	('Practical A pgtap', 'PA', true, false, 'Jaarbeurs Utrecht', 'Oud adres 1, Utrecht'),
	('Practical B pgtap', 'PB', false, true, 'World Forum, Den Haag', null);

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-practical-a1', 'con', 'published', 'Practical A zomer', now() + interval '30 days', now() + interval '31 days', 'Jaarbeurs Utrecht');

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.convention_id(convention_name text)
returns bigint
language sql
security definer
as $$
	select id from public.conventions where name = convention_name;
$$;

update public.con_editions set convention_id = pg_temp.convention_id('Practical A pgtap')
where event_id = (select id from public.events where slug = 'pgtap-practical-a1');

insert into public.staff (event_id, member_id)
select id, pg_temp.member_id('sp_staff') from public.events where slug = 'pgtap-practical-a1';

-- Three parts of A and one of B, each last changed by the manager.
insert into public.convention_practical_parts (convention_id, position, title, facts, is_for_staff, updated_by)
values
	(pg_temp.convention_id('Practical A pgtap'), 1, 'Parkeren en ov', '[{"label": "Auto", "value": "P1"}]', true, pg_temp.member_id('sp_manager')),
	(pg_temp.convention_id('Practical A pgtap'), 2, 'Afspraken', '[{"label": "Stand", "value": "Halve prijs"}]', false, pg_temp.member_id('sp_manager')),
	(pg_temp.convention_id('Practical A pgtap'), 3, 'De stand', '[{"label": "Maat", "value": "3 × 3 meter"}]', false, pg_temp.member_id('sp_manager')),
	(pg_temp.convention_id('Practical B pgtap'), 1, 'Parkeren', '[]', true, pg_temp.member_id('sp_manager'));

-- Read as the owner, so a test can name a part the signed-in person may not see.
create function pg_temp.part_id(part_title text)
returns bigint
language sql
security definer
as $$
	select id from public.convention_practical_parts where title = part_title;
$$;

create function pg_temp.updated_by(part_title text)
returns text
language sql
security definer
as $$
	select member.discord_handle
	from public.convention_practical_parts as part
	join public.members as member on member.id = part.updated_by
	where part.title = part_title;
$$;

-- What a convention's Praktisch holds now, as the owner reads it: its address, then each part in order.
create function pg_temp.practical(convention_name text)
returns text
language sql
security definer
as $$
	select coalesce(convention.address, '(geen adres)') || ' | ' || coalesce(
		string_agg(part.position::text || ' ' || part.title || ' ' || part.is_for_staff::text || ' ' || part.facts::text, ' | ' order by part.position),
		'(geen onderdelen)'
	)
	from public.conventions as convention
	left join public.convention_practical_parts as part on part.convention_id = convention.id
	where convention.name = convention_name
	group by convention.address;
$$;

-- The parts of a convention as the screen sends them back unchanged: in order, each with its id.
create function pg_temp.listed_parts(convention_name text)
returns jsonb
language sql
security definer
as $$
	select jsonb_agg(
		jsonb_build_object('id', part.id, 'title', part.title, 'facts', part.facts, 'is_for_staff', part.is_for_staff)
		order by part.position
	)
	from public.convention_practical_parts as part
	where part.convention_id = pg_temp.convention_id(convention_name);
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
-- Cons with edit access saves the whole Praktisch
-- ---------------------------------------------------------------------------------------------------

-- "Parkeren en ov" stays as it is, "Afspraken" goes, "De stand" moves up with a line more, the part of B is named but
-- must stay B's, and "Regels van de con" is new.
select pg_temp.sign_in('sp_editor');
select lives_ok(
	format(
		$$
			select public.set_convention_practical(%s, '  Jaarbeursplein 6, Utrecht ', %L::jsonb)
		$$,
		pg_temp.convention_id('Practical A pgtap'),
		jsonb_build_array(
			jsonb_build_object('id', pg_temp.part_id('Parkeren en ov'), 'title', 'Parkeren en ov', 'facts', '[{"label": "Auto", "value": "P1"}]'::jsonb, 'is_for_staff', true),
			jsonb_build_object('id', pg_temp.part_id('De stand'), 'title', 'De stand', 'facts', '[{"label": "Maat", "value": "3 × 3 meter"}, {"label": "Wifi", "value": "Geen"}]'::jsonb, 'is_for_staff', false),
			jsonb_build_object('id', pg_temp.part_id('Parkeren'), 'title', 'Overgenomen', 'facts', '[]'::jsonb, 'is_for_staff', false),
			jsonb_build_object('title', 'Regels van de con', 'facts', '[{"label": "Verkoop", "value": "Geen eten"}]'::jsonb, 'is_for_staff', true)
		)
	),
	'an editor of Cons saves the address and the parts of Praktisch'
);

select is(
	pg_temp.practical('Practical A pgtap'),
	'Jaarbeursplein 6, Utrecht'
		|| ' | 1 Parkeren en ov true [{"label": "Auto", "value": "P1"}]'
		|| ' | 2 De stand false [{"label": "Maat", "value": "3 × 3 meter"}, {"label": "Wifi", "value": "Geen"}]'
		|| ' | 4 Regels van de con true [{"label": "Verkoop", "value": "Geen eten"}]',
	'the address is trimmed, a part left out is removed, a changed part is saved, a new one is added, in the order sent'
);
select is(pg_temp.updated_by('Parkeren en ov'), 'sp_manager', 'an unchanged part keeps who changed it last');
select is(pg_temp.updated_by('De stand'), 'sp_editor', 'a changed part is stamped with who saved it');
select is(pg_temp.updated_by('Regels van de con'), 'sp_editor', 'a new part is stamped with who added it');
select is(
	pg_temp.practical('Practical B pgtap'),
	'(geen adres) | 1 Parkeren true []',
	'a part of another convention is not changed, even when its id is sent'
);

-- The manager sends everything back unchanged, with a blank address.
select pg_temp.sign_in('sp_manager');
select public.set_convention_practical(pg_temp.convention_id('Practical A pgtap'), '   ', pg_temp.listed_parts('Practical A pgtap'));

select is(
	pg_temp.practical('Practical A pgtap'),
	'(geen adres)'
		|| ' | 1 Parkeren en ov true [{"label": "Auto", "value": "P1"}]'
		|| ' | 2 De stand false [{"label": "Maat", "value": "3 × 3 meter"}, {"label": "Wifi", "value": "Geen"}]'
		|| ' | 3 Regels van de con true [{"label": "Verkoop", "value": "Geen eten"}]',
	'a blank address is none, and the parts close up in the order sent'
);
select is(pg_temp.updated_by('De stand'), 'sp_editor', 'a save that changes nothing about a part does not stamp it');


-- ---------------------------------------------------------------------------------------------------
-- Who is refused, and a save the table refuses
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sp_reader');
select throws_ok(
	format(
		$$ select public.set_convention_practical(%s, 'Ergens anders 1', '[]'::jsonb) $$,
		pg_temp.convention_id('Practical A pgtap')
	),
	'42501', null, 'read access to Cons does not change Praktisch'
);

select pg_temp.sign_in('sp_staff');
select throws_ok(
	format(
		$$ select public.set_convention_practical(%s, 'Ergens anders 1', '[]'::jsonb) $$,
		pg_temp.convention_id('Practical A pgtap')
	),
	'42501', null, 'nor does the staff of an edition, who reads the parts for the staff'
);

select pg_temp.sign_in('sp_editor');
select throws_ok(
	$$ select public.set_convention_practical(-1, 'Ergens anders 1', '[]'::jsonb) $$,
	'42501', null, 'a convention that does not exist is refused'
);
select throws_ok(
	format(
		$$ select public.set_convention_practical(%s, 'Ergens anders 1', %L::jsonb) $$,
		pg_temp.convention_id('Practical A pgtap'),
		jsonb_build_array(jsonb_build_object('title', repeat('x', 61), 'facts', '[]'::jsonb, 'is_for_staff', false))
	),
	'23514', null, 'the table refuses a title of more than 60 characters'
);

select is(
	pg_temp.practical('Practical A pgtap'),
	'(geen adres)'
		|| ' | 1 Parkeren en ov true [{"label": "Auto", "value": "P1"}]'
		|| ' | 2 De stand false [{"label": "Maat", "value": "3 × 3 meter"}, {"label": "Wifi", "value": "Geen"}]'
		|| ' | 3 Regels van de con true [{"label": "Verkoop", "value": "Geen eten"}]',
	'a refused save writes nothing: not the address, and no part removed'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call it
-- ---------------------------------------------------------------------------------------------------

reset role;

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.set_convention_practical(bigint, text, jsonb)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'only a signed-in member calls set_convention_practical'
);
select is(
	(select prosecdef from pg_proc where oid = 'public.set_convention_practical(bigint, text, jsonb)'::regprocedure),
	false,
	'it runs as the caller, so the policies of Praktisch decide'
);

select * from finish();

rollback;
