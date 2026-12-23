-- pgTAP tests for the migration show_con_contacts_to_editors: Cons with edit access reads the people at a con with how
-- to reach them, Cons with read access reads none of them but still the members of DAC with what they do for the con,
-- without Cons nobody reads either, and a member of DAC holds no note. Everything runs in one transaction that is
-- rolled back at the end.

begin;

select plan(6);

-- ---------------------------------------------------------------------------------------------------
-- Test people and a convention, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ed000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-con-contacts-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

-- The manager changes Cons, the reader only reads it (through the treasurer role, whose Cons cell is set to read here),
-- and the yakuza plans events without Cons.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7970000000000000' || person.number,
	('ed000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'cc_manager', 'event_manager'),
		(2, 'cc_reader', 'member'),
		(3, 'cc_yakuza', 'yakuza')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer' from public.members where discord_handle = 'cc_reader';

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Contacts pgtap', 'CP', true, false, 'Jaarbeurs Utrecht');

-- Someone at the con with every way to reach them, and the manager as the member of DAC who does the panels.
insert into public.convention_contacts (convention_id, name, role, organisation, email, phone, note)
select id, 'Name Surname', 'Standhouders', 'Jaarbeurs', 'events@example.com', '030 123 45 67', 'Belt liever'
from public.conventions where name = 'Contacts pgtap';

insert into public.convention_contacts (convention_id, member_id, role)
select convention.id, member.id, 'Panels en facturen'
from public.conventions as convention, public.members as member
where convention.name = 'Contacts pgtap' and member.discord_handle = 'cc_manager';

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
-- Who reads the people at the con
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cc_manager');
select results_eq(
	$$ select name, organisation, email, phone, note from public.convention_contacts where member_id is null $$,
	$$ values ('Name Surname', 'Jaarbeurs', 'events@example.com', '030 123 45 67', 'Belt liever') $$,
	'Cons with edit access reads the people at the con with how to reach them'
);
select is(
	(select count(*)::int from public.convention_contacts where member_id is not null),
	1,
	'and the members of DAC'
);

select pg_temp.sign_in('cc_reader');
select is(
	(select count(*)::int from public.convention_contacts where member_id is null),
	0,
	'Cons with read access reads nobody at the con'
);
select results_eq(
	$$ select role from public.convention_contacts where member_id is not null $$,
	$$ values ('Panels en facturen') $$,
	'but still the members of DAC with what they do for the con'
);

select pg_temp.sign_in('cc_yakuza');
select is((select count(*)::int from public.convention_contacts), 0, 'without Cons nobody reads either');


-- ---------------------------------------------------------------------------------------------------
-- A member of DAC holds no note
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cc_manager');
select throws_ok(
	$$ update public.convention_contacts set note = 'Belt liever' where member_id is not null $$,
	'23514',
	null,
	'a member of DAC has no note of their own here'
);

select * from finish();

rollback;
