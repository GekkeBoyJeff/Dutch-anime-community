-- pgTAP tests for the migration add_cons_people: who gets the names and photos of the members Cons names
-- (cons_people), who gets the members who may change Cons (list_cons_editors) and who is among them, and who may call
-- the two. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

-- The manager and the editor may change Cons, the reader only reads it (through the treasurer role, whose Cons cell is
-- set to read here), and the yakuza has none. The second manager has no account any more, so it is written out:
-- make_member always makes one.
select pg_temp.make_member('cp_manager', 'event_manager', name => 'Name Surname 1');
select pg_temp.make_member('cp_editor', internal_role => 'editor', name => 'Name Surname 2');
select pg_temp.make_member('cp_reader', internal_role => 'treasurer');
select pg_temp.make_member('cp_yakuza', 'yakuza', name => 'Name Surname 4');
select pg_temp.make_member('cp_member');
insert into public.members (discord_id, discord_name, discord_handle, rank)
values ('72000000000000006', 'Name Surname 6', 'cp_gone', 'event_manager');

update public.members set discord_avatar_url = 'https://example.com/' || discord_handle || '.png' where discord_handle like 'cp\_%';

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

-- The test people's ids, to ask cons_people() about and to pick them out of list_cons_editors().
create function pg_temp.test_people()
returns bigint[]
language sql
security definer
as $$
	select array_agg(id) from public.members where discord_handle like 'cp\_%';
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
