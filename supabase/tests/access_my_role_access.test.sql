-- pgTAP tests for my_role_access() (migration create_my_role_access): a member gets the cells of their own internal
-- roles with when each was given, a member without a role gets nothing, nobody sees another member's roles, and only
-- a signed-in user may call it. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(8);

-- Test people. Their roles carry the moment they were given, so the roles are written out.
select pg_temp.make_member('role_editor', 'trial_yakuza');
select pg_temp.make_member('role_none');
select pg_temp.make_member('role_treasurer', 'yakuza');

insert into public.member_internal_roles (member_id, internal_role, granted_at)
select member.id, given.internal_role::public.internal_role, given.granted_at::timestamptz
from (
	values
		('role_editor', 'editor', '2026-11-19 10:00+01'),
		('role_treasurer', 'treasurer', '2026-10-01 10:00+02')
) as given (handle, internal_role, granted_at)
join public.members as member on member.discord_handle = given.handle;

-- An editor gets what the editor role gives: edit on Evenementen, Cons and Inhoud, with when it was given.
select pg_temp.sign_in('role_editor');

select results_eq(
	$$ select internal_role::text, module::text, access::text from public.my_role_access() order by module::text $$,
	$$ values ('editor', 'cons', 'edit'), ('editor', 'content', 'edit'), ('editor', 'events', 'edit') $$,
	'An editor gets the cells of the editor role'
);

select is(
	(select distinct granted_at from public.my_role_access()),
	'2026-11-19 10:00+01'::timestamptz,
	'Each row says when the role was given'
);

select ok(
	not exists (select 1 from public.my_role_access() where internal_role = 'treasurer'),
	'An editor never sees the role of another member'
);

-- A treasurer gets only Geld.
select pg_temp.sign_in('role_treasurer');

select results_eq(
	$$ select internal_role::text, module::text, access::text from public.my_role_access() $$,
	$$ values ('treasurer', 'money', 'edit') $$,
	'A treasurer gets the cells of the treasurer role'
);

-- A member without an internal role gets nothing.
select pg_temp.sign_in('role_none');

select is_empty(
	$$ select * from public.my_role_access() $$,
	'A member without an internal role gets nothing'
);

-- The access table itself stays closed to them.
select is_empty(
	$$ select * from public.module_access $$,
	'A member without Beheer still cannot read the access table'
);

-- Only a signed-in user may call it.
reset role;
select ok(
	has_function_privilege('authenticated', 'public.my_role_access()', 'execute'),
	'A signed-in user may call my_role_access'
);

select ok(
	not has_function_privilege('anon', 'public.my_role_access()', 'execute'),
	'Someone who is not signed in may not call my_role_access'
);

select * from finish();

rollback;
