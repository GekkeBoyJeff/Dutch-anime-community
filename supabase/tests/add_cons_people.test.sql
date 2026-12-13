-- pgTAP tests for the migration add_cons_people: who gets the names and photos of the members Cons names
-- (cons_people), who gets the members who may change Cons (list_cons_editors) and who is among them, and who may call
-- the two. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e2000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-cons-people-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

-- The manager and the editor may change Cons, the reader only reads it (through the treasurer role, whose Cons cell is
-- set to read here), and the yakuza has none. The second manager has no account any more.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, discord_avatar_url)
select '7200000000000000' || person.number,
	case when person.number <= 5 then ('e2000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid end,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank,
	'https://example.com/' || person.handle || '.png'
from (
	values
		(1, 'cp_manager', 'event_manager'),
		(2, 'cp_editor', 'member'),
		(3, 'cp_reader', 'member'),
		(4, 'cp_yakuza', 'yakuza'),
		(5, 'cp_member', 'member'),
		(6, 'cp_gone', 'event_manager')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select member.id, given.internal_role::public.internal_role
from (values ('cp_editor', 'editor'), ('cp_reader', 'treasurer')) as given (handle, internal_role)
join public.members as member on member.discord_handle = given.handle;

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- The test people's ids, to ask cons_people() about and to pick them out of list_cons_editors().
create function pg_temp.test_people()
returns bigint[]
language sql
security definer
as $$
	select array_agg(id) from public.members where discord_handle like 'cp\_%';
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
-- cons_people: the names and photos, for whoever may open Cons
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cp_manager');
select results_eq(
	$$
		select name, avatar_url
		from public.cons_people(array[pg_temp.member_id('cp_editor'), pg_temp.member_id('cp_yakuza')])
		order by name
	$$,
	$$ values ('Name Surname 2', 'https://example.com/cp_editor.png'), ('Name Surname 4', 'https://example.com/cp_yakuza.png') $$,
	'an event manager gets the name and photo of the members a page of Cons names, also without Leden'
);
select is(
	(select count(*)::int from public.cons_people(array[pg_temp.member_id('cp_editor'), -1])),
	1,
	'a member that does not exist is left out'
);

select pg_temp.sign_in('cp_reader');
select is(
	(select name from public.cons_people(array[pg_temp.member_id('cp_manager')])),
	'Name Surname 1',
	'read access to Cons is enough for the names'
);

select pg_temp.sign_in('cp_yakuza');
select is_empty(
	$$ select * from public.cons_people(array[pg_temp.member_id('cp_manager')]) $$,
	'without Cons nobody gets a name'
);


-- ---------------------------------------------------------------------------------------------------
-- list_cons_editors: who may change Cons, for the choice of who keeps the contact
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cp_editor');
select results_eq(
	$$
		select name
		from public.list_cons_editors()
		where member_id = any (pg_temp.test_people())
	$$,
	$$ values ('Name Surname 1'), ('Name Surname 2') $$,
	'the members who may change Cons through their rank or an internal role, by name; not who only reads it, has none, or has no account'
);

select pg_temp.sign_in('cp_reader');
select is_empty(
	$$ select * from public.list_cons_editors() $$,
	'read access to Cons gives no one to choose'
);

select pg_temp.sign_in('cp_member');
select is_empty(
	$$ select * from public.list_cons_editors() $$,
	'without Cons there is no one to choose'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call them
-- ---------------------------------------------------------------------------------------------------

reset role;

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.cons_people(bigint[])', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'only a signed-in member calls cons_people'
);
select results_eq(
	$$
		select role, has_function_privilege(role, 'public.list_cons_editors()', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'only a signed-in member calls list_cons_editors'
);

select * from finish();

rollback;
