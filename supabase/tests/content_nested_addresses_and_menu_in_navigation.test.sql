-- pgTAP tests for addresses with more parts and the menu as data (migration nested_addresses_and_menu_in_navigation):
-- an address may have more parts, but never one where the code has a route of its own; a version is checked the same
-- way and goes live with such an address; the menu's columns are gone (the menu bar itself is tested in
-- menu_and_footer_per_page.test.sql). Everything runs in one transaction that is rolled back at the end.

begin;

select plan(28);

-- ---------------------------------------------------------------------------------------------------
-- Test people, made as the database owner.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e3000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-nested-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7300000000000000' || person.number,
	('e3000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	'stand_staff'::public.member_rank
from (
	values
		(1, 'na_editor'),
		(2, 'na_developer')
) as person (number, handle);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'na_editor'
union all
select id, 'web_developer'::public.internal_role from public.members where discord_handle = 'na_developer';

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

-- The open version of the page under test. Security definer, so it finds the row whoever is signed in.
create function pg_temp.open_version_id()
returns bigint
language sql
security definer
as $$
	select version.id
	from public.page_versions as version
	join public.pages as page on page.id = version.page_id
	where page.title = 'Pgtap genest' and version.status in ('draft', 'waiting', 'returned');
$$;


-- ---------------------------------------------------------------------------------------------------
-- Addresses with more parts
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('na_developer');
select lives_ok(
	$$ insert into public.pages (path, title) values ('/pgtap-over/geschiedenis', 'Pgtap genest') $$,
	'the web developer adds a page at an address of two parts'
);
select lives_ok(
	$$ insert into public.pages (path, title) values ('/pgtap-a/b-c/d', 'Pgtap diep') $$,
	'an address may have more parts'
);
select throws_ok($$ insert into public.pages (path, title) values ('/pgtap-over/', 'X') $$, '23514', null, 'an address does not end in a slash');
select throws_ok($$ insert into public.pages (path, title) values ('/pgtap-over//x', 'X') $$, '23514', null, 'an address has no empty part');
select throws_ok($$ insert into public.pages (path, title) values ('/pgtap-Over/x', 'X') $$, '23514', null, 'an address has no capitals');
select throws_ok($$ insert into public.pages (path, title) values ('/pgtap-over/-x', 'X') $$, '23514', null, 'a part does not start with a dash');
select throws_ok(
	format($$ insert into public.pages (path, title) values ('/%s', 'X') $$, repeat('a', 80)),
	'23514', null, 'an address is at most 80 characters'
);


-- ---------------------------------------------------------------------------------------------------
-- Never where the code has a route or a folder of its own
-- ---------------------------------------------------------------------------------------------------

select throws_ok($$ insert into public.pages (path, title) values ('/dashboard', 'X') $$, '23514', null, 'not the dashboard');
select throws_ok($$ insert into public.pages (path, title) values ('/dashboard/x', 'X') $$, '23514', null, 'not under the dashboard');
select throws_ok($$ insert into public.pages (path, title) values ('/login', 'X') $$, '23514', null, 'not sign-in');
select throws_ok($$ insert into public.pages (path, title) values ('/voorbeeld', 'X') $$, '23514', null, 'not the preview of the editor');
select throws_ok($$ insert into public.pages (path, title) values ('/enquete', 'X') $$, '23514', null, 'not the survey page');
select throws_ok($$ insert into public.pages (path, title) values ('/e', 'X') $$, '23514', null, 'not the old survey address');
select throws_ok($$ insert into public.pages (path, title) values ('/account-verwijderd', 'X') $$, '23514', null, 'not the page after deleting an account');
select throws_ok($$ insert into public.pages (path, title) values ('/media/x', 'X') $$, '23514', null, 'not the media folder');
select throws_ok($$ insert into public.pages (path, title) values ('/downloads', 'X') $$, '23514', null, 'not the downloads folder');
select throws_ok($$ insert into public.pages (path, title) values ('/404', 'X') $$, '23514', null, 'not the 404 page');
select throws_ok($$ insert into public.pages (path, title) values ('/events/x', 'X') $$, '23514', null, 'not under /events, where the events are');
select throws_ok($$ insert into public.pages (path, title) values ('/nieuws/x', 'X') $$, '23514', null, 'not under /nieuws, where the posts are');
select lives_ok(
	$$ insert into public.pages (path, title) values ('/events', 'Pgtap events'), ('/e-sports', 'Pgtap e-sports'), ('/login-hulp', 'Pgtap hulp') $$,
	'/events itself, and a word that only starts like a route, are fine'
);


-- ---------------------------------------------------------------------------------------------------
-- A version is checked the same way and goes live with its address
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('na_editor');
select lives_ok(
	$$ insert into public.page_versions (page_id, blocks)
	select id, '[{"id": "a", "block": "PageHeader", "props": {"title": "Geschiedenis"}}]' from public.pages where title = 'Pgtap genest' $$,
	'an editor starts a version of the page'
);
select throws_ok(
	format($$ update public.page_versions set path = '/nieuws/geschiedenis' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'a version cannot move the page under /nieuws'
);
select lives_ok(
	format($$ update public.page_versions set path = '/pgtap-over/het-begin' where id = %s $$, pg_temp.open_version_id()),
	'a version moves the page to another address of two parts'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.open_version_id()),
	'the editor sends it'
);

select pg_temp.sign_in('na_developer');
select lives_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.open_version_id()),
	'the web developer approves it'
);
select is(
	(select path || ' ' || array_to_string(old_paths, ',') from public.pages where title = 'Pgtap genest'),
	'/pgtap-over/het-begin /pgtap-over/geschiedenis',
	'the page has its new address and keeps the old one'
);


-- ---------------------------------------------------------------------------------------------------
-- The menu is data of the menu bar, not of the pages
-- ---------------------------------------------------------------------------------------------------

reset role;
select set_config('request.jwt.claims', '', true);
select hasnt_column('public', 'pages', 'menu_place', 'a page has no place in the menu of its own');
select hasnt_column('public', 'page_versions', 'menu_line', 'a version has no line in the menu');

select * from finish();

rollback;
