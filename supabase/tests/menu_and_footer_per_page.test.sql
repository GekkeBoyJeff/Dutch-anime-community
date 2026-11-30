-- pgTAP tests for the menu bar and footer per page (migration menu_and_footer_per_page): Home always holds both, another
-- page may hold its own or none (then it follows Home); they get the checks of the blocks; the current item of the menu
-- goes live on approval; the site reads them; the record of its own kind is gone, and the web developer removes pages,
-- never Home. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(18);

-- ---------------------------------------------------------------------------------------------------
-- Test people and pages, made as the database owner.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e4000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-frame-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7400000000000000' || person.number,
	('e4000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	'stand_staff'::public.member_rank
from (
	values
		(1, 'mf_editor'),
		(2, 'mf_developer')
) as person (number, handle);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'mf_editor'
union all
select id, 'web_developer'::public.internal_role from public.members where discord_handle = 'mf_developer';

-- Home, live with its menu bar and footer. A fresh database has no pages, so the test makes it unless it is there.
insert into public.pages (path, title)
select '/', 'Home'
where not exists (select 1 from public.pages where path = '/');
insert into public.page_versions (page_id, blocks, status, navigation, footer)
select id, '[]', 'live', '{"brand": {"title": "DAC", "src": "/media/dac-logo.svg"}}', '{"brand": {"title": "DAC", "src": "/media/dac-logo.svg"}}'
from public.pages where path = '/' and live_version_id is null;
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/' and version.status = 'live'
	order by version.id desc
	limit 1
) where path = '/' and live_version_id is null;

-- The page under test, and a page to remove.
insert into public.pages (path, title) values ('/pgtap-eigen', 'Pgtap eigen'), ('/pgtap-weg', 'Pgtap weg');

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
	where page.path = '/pgtap-eigen' and version.status in ('draft', 'waiting', 'returned');
$$;


-- ---------------------------------------------------------------------------------------------------
-- Home holds them; another page may follow Home
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'pages', 'kind', 'the menu bar and footer are no record of their own any more');

select pg_temp.sign_in('mf_editor');
select throws_ok(
	$$ insert into public.page_versions (page_id, blocks) select id, '[]' from public.pages where path = '/' $$,
	'23514', null, 'a version of Home without a menu bar and a footer cannot be'
);
select lives_ok(
	$$ insert into public.page_versions (page_id, blocks) select id, '[]' from public.pages where path = '/pgtap-eigen' $$,
	'a version of another page without them follows Home'
);


-- ---------------------------------------------------------------------------------------------------
-- The checks of the blocks
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	format($$ update public.page_versions set navigation = '[]' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'a menu bar is the props of Navigation, an object'
);
select throws_ok(
	format($$ update public.page_versions set navigation = '{"items": [{"value": "X", "url": "javascript:alert(1)"}]}' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'a link in the menu bar is never javascript:'
);
select throws_ok(
	format($$ update public.page_versions set footer = '{"about": {"dangerouslySetInnerHTML": {"__html": "<b>x</b>"}}}' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'the footer holds no raw HTML'
);
select throws_ok(
	format($$ update public.page_versions set active_menu_url = 'agenda' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'the current item is an address on the site'
);


-- ---------------------------------------------------------------------------------------------------
-- Its own menu bar and current item go live on approval, and the site reads them
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	format(
		$$ update public.page_versions set navigation = '{"brand": {"title": "Eigen", "src": "/media/dac-logo.svg"}, "items": [{"value": "Agenda", "url": "/agenda"}]}', active_menu_url = '/agenda' where id = %s $$,
		pg_temp.open_version_id()
	),
	'an editor gives the page its own menu bar and chooses its current item'
);
select is(
	(select active_menu_url from public.pages where path = '/pgtap-eigen'),
	null, 'until it is approved the page has no current item'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.open_version_id()),
	'the editor sends it'
);

select pg_temp.sign_in('mf_developer');
select lives_ok(
	$$ select public.approve_page_version(version.id) from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-eigen' and version.status = 'waiting' $$,
	'the web developer approves it'
);
select is(
	(select active_menu_url from public.pages where path = '/pgtap-eigen'),
	'/agenda', 'the current item is live'
);

reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select is(
	(
		select version.navigation -> 'brand' ->> 'title'
		from public.pages as page
		join public.page_versions as version on version.id = page.live_version_id
		where page.path = '/pgtap-eigen'
	),
	'Eigen', 'the site reads the menu bar of a live page'
);
select ok(
	(
		select version.footer is not null
		from public.pages as page
		join public.page_versions as version on version.id = page.live_version_id
		where page.path = '/'
	),
	'the site reads the footer of Home'
);
select is(
	(select active_menu_url from public.pages where path = '/pgtap-eigen'),
	'/agenda', 'the site reads the current item'
);


-- ---------------------------------------------------------------------------------------------------
-- The web developer removes pages, never Home
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mf_developer');
delete from public.pages where path = '/pgtap-weg';
select is((select count(*)::int from public.pages where path = '/pgtap-weg'), 0, 'the web developer removes a page');
delete from public.pages where path = '/';
select is((select count(*)::int from public.pages where path = '/'), 1, 'but never Home');

select pg_temp.sign_in('mf_editor');
delete from public.pages where path = '/pgtap-eigen';
select is((select count(*)::int from public.pages where path = '/pgtap-eigen'), 1, 'an editor removes no page');

select * from finish();

rollback;
