-- pgTAP tests for the migration add_practical_part_icons: a part of Praktisch has an icon from the fixed set, the info
-- sign when none is given; set_convention_practical() saves a part's icon, counts a changed icon as a change and keeps
-- a part's icon when none is sent; and who may write the column. Everything runs in one transaction that is rolled back
-- at the end.

begin;

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- A member who may change Cons, and a convention with two parts, created as the database owner
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('e4000000-0000-4000-8000-000000000001', 'pgtap-part-icons-1@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('740000000000000001', 'e4000000-0000-4000-8000-000000000001', 'Name Surname 1', 'pi_manager', 'event_manager'),
	('740000000000000002', null, 'Name Surname 2', 'pi_earlier', 'event_manager');

insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Part icons pgtap', 'PI', true, false, 'Jaarbeurs Utrecht');

create function pg_temp.convention_id()
returns bigint
language sql
security definer
as $$
	select id from public.conventions where name = 'Part icons pgtap';
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- Both parts were last changed by another member, so a test can see which ones a save stamps.
insert into public.convention_practical_parts (convention_id, position, title, icon, facts, is_for_staff, updated_by)
values
	(pg_temp.convention_id(), 1, 'Parkeren en ov', 'car', '[]', true, pg_temp.member_id('pi_earlier')),
	(pg_temp.convention_id(), 2, 'Afspraken', 'gem', '[]', false, pg_temp.member_id('pi_earlier'));

-- Read as the owner: one part by its title.
create function pg_temp.part(part_title text)
returns public.convention_practical_parts
language sql
security definer
as $$
	select * from public.convention_practical_parts where convention_id = pg_temp.convention_id() and title = part_title;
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
-- The column
-- ---------------------------------------------------------------------------------------------------

insert into public.convention_practical_parts (convention_id, position, title)
values (pg_temp.convention_id(), 9, 'Zonder icoon');

select is(
	(pg_temp.part('Zonder icoon')).icon,
	'info'::public.practical_part_icon,
	'a part without an icon gets the info sign'
);

select throws_ok(
	$$ insert into public.convention_practical_parts (convention_id, title, icon) values (pg_temp.convention_id(), 'Fout', 'rocket') $$,
	'22P02',
	null,
	'an icon outside the fixed set is refused'
);

delete from public.convention_practical_parts where title = 'Zonder icoon';


-- ---------------------------------------------------------------------------------------------------
-- Saving Praktisch with its icons
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pi_manager');

-- The first part only changes its icon; the second is sent without one; two new parts, one with an icon.
select lives_ok(
	format(
		$$ select public.set_convention_practical(%s, null, %L::jsonb) $$,
		pg_temp.convention_id(),
		jsonb_build_array(
			jsonb_build_object('id', (pg_temp.part('Parkeren en ov')).id, 'title', 'Parkeren en ov', 'icon', 'door', 'facts', '[]'::jsonb, 'is_for_staff', true),
			jsonb_build_object('id', (pg_temp.part('Afspraken')).id, 'title', 'Afspraken', 'facts', '[]'::jsonb, 'is_for_staff', false),
			jsonb_build_object('title', 'Regels van de con', 'icon', 'warning', 'facts', '[]'::jsonb, 'is_for_staff', true),
			jsonb_build_object('title', 'Wifi', 'facts', '[]'::jsonb, 'is_for_staff', false)
		)
	),
	'Cons with edit access saves Praktisch with its icons'
);

reset role;

select is((pg_temp.part('Parkeren en ov')).icon, 'door'::public.practical_part_icon, 'a changed icon is saved');
select is(
	(pg_temp.part('Parkeren en ov')).updated_by,
	pg_temp.member_id('pi_manager'),
	'a part whose only change is its icon counts as changed'
);
select is((pg_temp.part('Afspraken')).icon, 'gem'::public.practical_part_icon, 'a part sent without an icon keeps its own');
select is(
	(pg_temp.part('Afspraken')).updated_by,
	pg_temp.member_id('pi_earlier'),
	'a part sent without an icon and otherwise the same is not changed'
);
select results_eq(
	$$
		select title, icon::text
		from public.convention_practical_parts
		where convention_id = pg_temp.convention_id() and title in ('Regels van de con', 'Wifi')
		order by title
	$$,
	$$ values ('Regels van de con', 'warning'), ('Wifi', 'info') $$,
	'a new part gets the icon sent with it, or the info sign'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may write the column
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select
			has_column_privilege('authenticated', 'public.convention_practical_parts', 'icon', 'insert'),
			has_column_privilege('authenticated', 'public.convention_practical_parts', 'icon', 'update'),
			has_column_privilege('anon', 'public.convention_practical_parts', 'icon', 'update')
	$$,
	$$ values (true, true, false) $$,
	'a signed-in member may write the icon, as the policies of Cons allow; anon may not'
);

select * from finish();

rollback;
