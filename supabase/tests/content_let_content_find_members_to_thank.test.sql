-- pgTAP tests for finding a member to thank (migration let_content_find_members_to_thank): someone who may edit Inhoud
-- finds members of the server by name or Discord username, with or without an account, never someone who left the
-- server or deleted their account, and nobody from fewer than two letters; a member without that access finds nobody,
-- and anon may not call it. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(7);

-- 1 edits the site, 2 is a plain member; 3 has no account, 4 left the server, 5 deleted their account. 3 to 5 have no
-- account, so they are written out: make_member always makes one.
select pg_temp.make_member('thanks_editor', internal_role => 'editor');
select pg_temp.make_member('thanks_member');
insert into public.members (discord_id, discord_name, discord_handle, display_name, rank, in_server, deleted_at)
values
	('67000000000000003', 'Pgtapnaam Drie', 'pgtap_no_account', 'Pgtapnaam', 'member', true, null),
	('67000000000000004', 'Pgtapnaam Vier', 'pgtap_left', null, 'member', false, null),
	('67000000000000005', 'Pgtapnaam Vijf', 'pgtap_deleted', null, 'member', true, now());

select pg_temp.sign_in('thanks_editor');

select results_eq(
	$$ select name, handle from public.search_thanks_members('pgtapnaam') $$,
	$$ values ('Pgtapnaam'::text, 'pgtap_no_account'::text) $$,
	'an editor finds a member of the server without an account, by name, and not who left or deleted their account'
);
select results_eq(
	$$ select name from public.search_thanks_members('pgtap_no_acc') $$,
	$$ values ('Pgtapnaam'::text) $$,
	'an editor finds a member by their Discord username'
);
select is_empty(
	$$ select * from public.search_thanks_members('p') $$,
	'one letter finds nobody'
);

select pg_temp.sign_in('thanks_member');

select is_empty(
	$$ select * from public.search_thanks_members('pgtapnaam') $$,
	'a member without edit access to Inhoud finds nobody'
);

reset role;

select ok(
	not has_function_privilege('anon', 'public.search_thanks_members(text)', 'execute'),
	'anon may not call it'
);
select ok(
	has_function_privilege('authenticated', 'public.search_thanks_members(text)', 'execute'),
	'a signed-in member may call it'
);
select is(
	(select prosecdef from pg_proc where oid = 'public.search_thanks_members(text)'::regprocedure),
	true,
	'it reads members as its owner, because Inhoud may not read the members table'
);

select * from finish();
rollback;
