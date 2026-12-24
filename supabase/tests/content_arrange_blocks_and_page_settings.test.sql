-- pgTAP tests for the page editor over the whole screen (migration arrange_blocks_and_page_settings): a version carries
-- the page's settings, which go live with it (a changed address is kept as an old one); Home stays at / and on the
-- site; the blocks of an earlier live version can be put back, even with props outside the fields; the site reads the
-- settings of a live page. The rules for the blocks themselves are in content.test.sql. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- Test people and pages, made as the database owner.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e2000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-arrange-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7200000000000000' || person.number,
	('e2000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ab_member', 'member'),
		(2, 'ab_editor', 'stand_staff'),
		(3, 'ab_developer', 'stand_staff')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'ab_editor'
union all
select id, 'web_developer'::public.internal_role from public.members where discord_handle = 'ab_developer';

-- Home, live with one block: it must stay on the site. A fresh database has no pages, so the test makes Home and its
-- live version unless they are already there.
insert into public.pages (path, title)
select '/', 'Home'
where not exists (select 1 from public.pages where path = '/');
insert into public.page_versions (page_id, blocks, status, navigation, footer)
select id, '[{"id": "a", "block": "Hero", "props": {"title": "Home"}}]', 'live', '{"brand": {"title": "DAC", "src": "/media/dac-logo.svg"}}', '{"brand": {"title": "DAC", "src": "/media/dac-logo.svg"}}'
from public.pages where path = '/' and live_version_id is null;
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/' and version.status = 'live'
	order by version.id desc
	limit 1
) where path = '/' and live_version_id is null;

-- The page under test, live with one block.
insert into public.pages (path, title) values ('/pgtap-schikken', 'Pgtap schikken');
insert into public.page_versions (page_id, blocks, status)
select id, '[{"id": "a", "block": "PageHeader", "props": {"title": "Oud"}}]', 'live'
from public.pages where path = '/pgtap-schikken';
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-schikken'
) where path = '/pgtap-schikken';

-- The page's id, kept in a setting: its address changes during the test, and the setting is readable in every role.
select set_config('pgtap.page_id', (select id::text from public.pages where path = '/pgtap-schikken'), true);

create function pg_temp.page_id()
returns bigint
language sql
as $$
	select current_setting('pgtap.page_id')::bigint;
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

-- The ids of test rows. Security definer, so they find the row whoever is signed in.
create function pg_temp.open_version_id()
returns bigint
language sql
security definer
as $$
	select id from public.page_versions where page_id = pg_temp.page_id() and status in ('draft', 'waiting', 'returned');
$$;

create function pg_temp.first_version_id()
returns bigint
language sql
security definer
as $$
	select min(id) from public.page_versions where page_id = pg_temp.page_id();
$$;

create function pg_temp.page_row()
returns public.pages
language sql
security definer
as $$
	select * from public.pages where id = pg_temp.page_id();
$$;


-- ---------------------------------------------------------------------------------------------------
-- Settings go live with the version
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ab_editor');
select lives_ok(
	format(
		$$ insert into public.page_versions (page_id, blocks, title, path, description)
		values (%s, '[{"id": "a", "block": "PageHeader", "props": {"title": "Nieuw"}}]', 'Pgtap nieuw', '/pgtap-nieuw-adres', 'Een beschrijving.') $$,
		pg_temp.page_id()
	),
	'an editor changes the title, address and description in a draft'
);
select is((pg_temp.page_row()).path, '/pgtap-schikken', 'until it is approved the page keeps its address');
select throws_ok(
	format($$ update public.page_versions set title = repeat('x', 41) where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'a title is at most 40 characters'
);
select throws_ok(
	format($$ update public.page_versions set path = '/Met Spaties' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'an address is lower case words with dashes'
);
select throws_ok(
	$$ insert into public.page_versions (page_id, blocks, navigation, footer, is_visible)
	select page.id, version.blocks, version.navigation, version.footer, false
	from public.pages as page join public.page_versions as version on version.id = page.live_version_id
	where page.path = '/' $$,
	'23514', null, 'Home cannot be taken off the site'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.open_version_id()),
	'the editor sends it'
);

select pg_temp.sign_in('ab_developer');
select lives_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.open_version_id()),
	'the web developer approves it'
);
select is(
	(select title || ' ' || path || ' ' || description from public.pages where id = pg_temp.page_id()),
	'Pgtap nieuw /pgtap-nieuw-adres Een beschrijving.', 'the settings of the version are live'
);
select is((pg_temp.page_row()).old_paths, array['/pgtap-schikken'], 'the old address is kept, to send old links on');


-- ---------------------------------------------------------------------------------------------------
-- Putting the blocks of an earlier version back
-- ---------------------------------------------------------------------------------------------------

-- The web developer puts a version live in which the header has a prop the editor cannot change.
select pg_temp.sign_in('ab_developer');
select lives_ok(
	format(
		$$ insert into public.page_versions (page_id, blocks) values (%s, '[{"id": "a", "block": "PageHeader", "props": {"title": "Nieuw", "variant": "rules"}}]') $$,
		pg_temp.page_id()
	),
	'the web developer changes a prop outside the fields'
);
select lives_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.open_version_id()),
	'and puts it live'
);

select pg_temp.sign_in('ab_editor');
select lives_ok(
	format(
		$$ insert into public.page_versions (page_id, blocks) select %s, blocks from public.page_versions where id = %s $$,
		pg_temp.page_id(), pg_temp.first_version_id()
	),
	'an editor puts back the blocks of the first version, prop outside the fields and all'
);
select is(
	(select blocks -> 0 -> 'props' ->> 'title' from public.page_versions where id = pg_temp.open_version_id()),
	'Oud', 'the concept has the blocks of that version'
);
select is((pg_temp.page_row()).title, 'Pgtap nieuw', 'the page on the site stays as it is');
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,title}', '"Weer nieuw"') where id = %s $$, pg_temp.open_version_id()),
	'the editor changes a field of what was put back'
);

-- ---------------------------------------------------------------------------------------------------
-- A field filled in for the first time
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ab_editor');
select lives_ok(
	format(
		$$ update public.page_versions set blocks = blocks || '[{"id": "z", "block": "ClosingCall", "props": {"title": "Kom erbij.", "actions": [{"value": "Word lid", "url": "/word-lid"}]}}]' where id = %s $$,
		pg_temp.open_version_id()
	),
	'an editor adds a closing block with one button'
);
select lives_ok(
	format(
		$$ update public.page_versions set blocks = jsonb_set(jsonb_set(blocks, '{1,props,actions,1}', '{"value": "Agenda", "url": "/agenda"}'), '{1,props,picture}', '{"src": "/media/amelia-zwaait.png"}') where id = %s $$,
		pg_temp.open_version_id()
	),
	'and later fills in a second button and Amelia, objects that were not there'
);

select lives_ok(
	format(
		$$ update public.page_versions set blocks = blocks || '[{"id": "t", "block": "Team", "props": {"title": "Wie wat doet."}}]' where id = %s $$,
		pg_temp.open_version_id()
	),
	'an editor adds a team block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{2,props,groups}', '["site", "leadership"]') where id = %s $$, pg_temp.open_version_id()),
	'and picks its groups as a list of words'
);

-- ---------------------------------------------------------------------------------------------------
-- The site
-- ---------------------------------------------------------------------------------------------------

reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select is(
	(select description from public.pages where id = pg_temp.page_id()),
	'Een beschrijving.', 'the site reads the settings of a live page'
);

select * from finish();

rollback;
