-- pgTAP tests for Inhoud (migration create_content, with the rules of arrange_blocks_and_page_settings): what the site
-- (anon) reads (live pages and published posts, never a concept, never the amount of a partnership); who reads and
-- writes pages, versions, posts, partnerships and media; that only the web developer adds and removes pages; that
-- editors add, arrange, hide and change blocks; that a page never goes live without the web developer's approval (send,
-- send back, approve), and never unseen; that publishing a paid partnership makes exactly one income in Geld; and that
-- an ended partnership goes offline. Everything runs in one transaction that is rolled back at the end; it makes its
-- own people, page and posts. No block or partner holds a javascript: link.

begin;

select plan(73);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e1000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-content-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7100000000000000' || person.number,
	('e1000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'co_member', 'member'),
		(2, 'co_yakuza', 'yakuza'),
		(3, 'co_editor', 'stand_staff'),
		(4, 'co_developer', 'stand_staff'),
		(5, 'co_head_yakuza', 'head_yakuza')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'co_editor'
union all
select id, 'web_developer'::public.internal_role from public.members where discord_handle = 'co_developer';

-- Home, which may never be removed. A fresh database has no pages, so the test makes it unless it is already there.
insert into public.pages (path, title)
select '/', 'Home'
where not exists (select 1 from public.pages where path = '/');

-- A page with a live version of two blocks, made as the owner.
insert into public.pages (path, title) values ('/pgtap-pagina', 'Pgtap pagina');
insert into public.page_versions (page_id, blocks, status)
select id, '[{"id": "a", "block": "PageHeader", "props": {"title": "Oud"}}, {"id": "b", "block": "Questions", "props": {"title": "Vragen."}}]', 'live'
from public.pages where path = '/pgtap-pagina';
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-pagina'
) where path = '/pgtap-pagina';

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

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- The ids of test rows. Security definer, so they find the row whoever is signed in; RLS would hide it from most.
create function pg_temp.page_id()
returns bigint
language sql
security definer
as $$
	select id from public.pages where path = '/pgtap-pagina';
$$;

create function pg_temp.open_version_id()
returns bigint
language sql
security definer
as $$
	select id from public.page_versions where page_id = pg_temp.page_id() and status in ('draft', 'waiting', 'returned');
$$;

create function pg_temp.live_title()
returns text
language sql
security definer
as $$
	select version.blocks -> 0 -> 'props' ->> 'title'
	from public.pages as page join public.page_versions as version on version.id = page.live_version_id
	where page.path = '/pgtap-pagina';
$$;

create function pg_temp.post_id(post_title text)
returns bigint
language sql
security definer
as $$
	select id from public.posts where title = post_title;
$$;

create function pg_temp.notification_count(handle text, notification_title text)
returns integer
language sql
security definer
as $$
	select count(*)::int from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title = notification_title;
$$;


-- ---------------------------------------------------------------------------------------------------
-- Pages: only the web developer adds and removes them
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_editor');
select throws_ok(
	$$ insert into public.pages (path, title) values ('/pgtap-nieuw', 'Nieuw') $$,
	'42501', null, 'an editor adds no page'
);
delete from public.pages where path = '/pgtap-pagina';
select is((select count(*)::int from public.pages where path = '/pgtap-pagina'), 1, 'an editor removes no page');
select throws_ok(
	format($$ update public.pages set live_version_id = null where id = %s $$, pg_temp.page_id()),
	'42501', null, 'an editor cannot put a version live or take it off'
);

select pg_temp.sign_in('co_head_yakuza');
select throws_ok(
	$$ insert into public.pages (path, title) values ('/pgtap-nieuw', 'Nieuw') $$,
	'42501', null, 'the hoofd yakuza, with edit access to Inhoud, adds no page either'
);

select pg_temp.sign_in('co_developer');
select lives_ok(
	$$ insert into public.pages (path, title) values ('/pgtap-nieuw', 'Nieuw') $$,
	'the web developer adds a page with a title and an address'
);
select throws_ok(
	$$ insert into public.pages (path, title) values ('/Geen Adres', 'Fout') $$,
	'23514', null, 'an address is lower case words with hyphens'
);
delete from public.pages where path = '/';
select is((select count(*)::int from public.pages where path = '/'), 1, 'Home cannot be removed');
delete from public.pages where path = '/pgtap-nieuw';
select is((select count(*)::int from public.pages where path = '/pgtap-nieuw'), 0, 'the web developer removes a page');


-- ---------------------------------------------------------------------------------------------------
-- Versions: editors add, arrange, hide and change blocks; a block keeps its shape and safe links
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_member');
select is((select count(*)::int from public.pages where path = '/pgtap-pagina'), 1, 'a member reads a live page');
select is(
	(select count(*)::int from public.page_versions where page_id = pg_temp.page_id()),
	1, 'a member without Inhoud reads only the live version'
);
select throws_ok(
	format($$ insert into public.page_versions (page_id, blocks) values (%s, '[]') $$, pg_temp.page_id()),
	'42501', null, 'a member starts no draft'
);

select pg_temp.sign_in('co_yakuza');
select throws_ok(
	format($$ insert into public.page_versions (page_id, blocks) values (%s, '[]') $$, pg_temp.page_id()),
	'42501', null, 'a yakuza (Inhoud read) starts no draft'
);

select pg_temp.sign_in('co_editor');
select lives_ok(
	format(
		$$ insert into public.page_versions (page_id, blocks) values (%s, '[{"id": "a", "block": "PageHeader", "props": {"title": "Nieuw"}}, {"id": "b", "block": "Questions", "props": {"title": "Vragen."}}]') $$,
		pg_temp.page_id()
	),
	'an editor starts a draft from the blocks of the live page, with a changed field'
);
select is(
	(select status::text from public.page_versions where id = pg_temp.open_version_id()),
	'draft', 'a new version is a draft'
);
select is(
	(select title || ' ' || path from public.page_versions where id = pg_temp.open_version_id()),
	'Pgtap pagina /pgtap-pagina', 'a new version starts with the settings of the page'
);
select throws_ok(
	format($$ insert into public.page_versions (page_id, blocks) values (%s, '[{"id": "a", "block": "PageHeader", "props": {}}, {"id": "b", "block": "Questions", "props": {}}]') $$, pg_temp.page_id()),
	'23505', null, 'a page has one open version'
);
select lives_ok(
	format($$ update public.page_versions set blocks = blocks || '[{"id": "c", "block": "ClosingCall", "props": {"title": "Kom erbij."}}]' where id = %s $$, pg_temp.open_version_id()),
	'an editor adds a block the editor knows'
);
select throws_ok(
	format($$ update public.page_versions set blocks = blocks || '[{"id": "a", "block": "ClosingCall", "props": {}}]' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'two blocks never share an id'
);
select throws_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,extra}', '1') where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'a block holds only its id, its name, its props and hidden'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_build_array(blocks -> 1, blocks -> 0, blocks -> 2) where id = %s $$, pg_temp.open_version_id()),
	'an editor moves a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,hidden}', 'true') where id = %s $$, pg_temp.open_version_id()),
	'an editor hides a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,items}', '[{"id": "x", "title": "Een vraag?", "value": "Ja."}]') where id = %s $$, pg_temp.open_version_id()),
	'an editor adds an item to a list'
);
select throws_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,link}', '{"value": "Klik", "url": "javascript:alert(1)"}') where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'a javascript: link in a block is refused'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_build_array(blocks -> 1, blocks -> 0) where id = %s $$, pg_temp.open_version_id()),
	'an editor removes a block and moves one back'
);
select throws_ok(
	format($$ update public.page_versions set path = '/' where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'no page but Home takes the address /'
);
select throws_ok(
	format($$ update public.page_versions set status = 'live' where id = %s $$, pg_temp.open_version_id()),
	'42501', null, 'an editor cannot set a status'
);

select pg_temp.sign_out();
set local role anon;
select is(
	(select count(*)::int from public.page_versions where page_id = pg_temp.page_id()),
	1, 'the site reads the live version only, never the draft'
);
select is(pg_temp.live_title(), 'Oud', 'the live page stays as it was');
reset role;

select pg_temp.sign_in('co_developer');
select lives_ok(
	format($$ update public.page_versions set blocks = blocks || '[{"id": "c", "block": "ClosingCall", "props": {}}]' where id = %s $$, pg_temp.open_version_id()),
	'the web developer adds a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = blocks - 2 where id = %s $$, pg_temp.open_version_id()),
	'the web developer removes a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,variant}', '"rules"') where id = %s $$, pg_temp.open_version_id()),
	'the web developer changes any prop of a block'
);
select throws_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,photo}', '{"src": "javascript:alert(1)"}') where id = %s $$, pg_temp.open_version_id()),
	'23514', null, 'the web developer cannot put a javascript: link in a block either'
);


-- ---------------------------------------------------------------------------------------------------
-- Approval: send, send back, send again, approve
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_editor');
select throws_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.open_version_id()),
	'42501', null, 'an editor approves nothing'
);

select pg_temp.sign_in('co_head_yakuza');
select throws_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.open_version_id()),
	'42501', null, 'the hoofd yakuza approves no page: only the web developer does'
);

select pg_temp.sign_in('co_yakuza');
select throws_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.open_version_id()),
	'42501', null, 'a yakuza (Inhoud read) sends nothing for approval'
);

select pg_temp.sign_in('co_editor');
select lives_ok(
	format($$ select public.send_page_for_approval(%s, 'Nieuwe kop.') $$, pg_temp.open_version_id()),
	'an editor sends the draft for approval'
);
select is(
	(select status::text from public.page_versions where id = pg_temp.open_version_id()),
	'waiting', 'the version waits'
);
select is(pg_temp.notification_count('co_developer', 'Pgtap pagina wacht op je'), 1, 'the web developer gets a notification');
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{1,props,intro}', '"Nog even bijgewerkt."') where id = %s $$, pg_temp.open_version_id()),
	'the editor keeps editing while it waits'
);
select is(
	(select status::text from public.page_versions where id = pg_temp.open_version_id()),
	'waiting', 'and it still waits'
);
select is(pg_temp.live_title(), 'Oud', 'while it waits the page stays as it was');

select pg_temp.sign_in('co_developer');
select throws_ok(
	format($$ select public.return_page_version(%s, '  ') $$, pg_temp.open_version_id()),
	'23514', null, 'sending back needs a word'
);
select lives_ok(
	format($$ select public.return_page_version(%s, 'Korter graag.') $$, pg_temp.open_version_id()),
	'the web developer sends it back with a word'
);
select is(pg_temp.notification_count('co_editor', 'Pgtap pagina is teruggestuurd'), 1, 'the editor hears it was sent back');
select is(pg_temp.live_title(), 'Oud', 'sent back, the page stays as it was');

select pg_temp.sign_in('co_editor');
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,title}', '"Korter"') where id = %s $$, pg_temp.open_version_id()),
	'the editor changes a version that was sent back'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.open_version_id()),
	'and sends it again'
);

select pg_temp.sign_in('co_developer');
select throws_ok(
	format($$ select public.approve_page_version(%s, now() - interval '1 hour') $$, pg_temp.open_version_id()),
	'PT409', null, 'approving refuses a version that changed after the web developer looked at it'
);
select lives_ok(
	format(
		$$ select public.approve_page_version(%s, (select edited_at from public.page_versions where id = %s)) $$,
		pg_temp.open_version_id(), pg_temp.open_version_id()
	),
	'the web developer approves it as they saw it'
);
select is(pg_temp.live_title(), 'Korter', 'approved, the new version is live');
select is(
	(select count(*)::int from public.page_versions where page_id = pg_temp.page_id() and status = 'replaced'),
	1, 'the version before it is kept as replaced'
);
select is(pg_temp.notification_count('co_editor', 'Pgtap pagina staat live'), 1, 'the editor hears it is live');


-- ---------------------------------------------------------------------------------------------------
-- Posts and paid partnerships
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_yakuza');
select throws_ok(
	$$ insert into public.posts (kind, title) values ('news', 'Pgtap yakuza') $$,
	'42501', null, 'a yakuza (Inhoud read) writes no post'
);

select pg_temp.sign_in('co_editor');
select lives_ok(
	$$ insert into public.posts (kind, title, intro, photo_path, is_with_partner, partner_name, partner_url)
	values ('news', 'Pgtap samenwerking', 'Een korte beschrijving.', '/media/dac-stand.jpg', true, 'Pgtap partner', 'https://example.com') $$,
	'an editor writes a post'
);
select throws_ok(
	format($$ update public.posts set partner_url = 'javascript:alert(1)' where id = %s $$, pg_temp.post_id('Pgtap samenwerking')),
	'23514', null, 'a javascript: partner link is refused'
);
select throws_ok(
	format($$ update public.posts set partner_url = 'http://example.com' where id = %s $$, pg_temp.post_id('Pgtap samenwerking')),
	'23514', null, 'a partner link starts with https://'
);
select lives_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, current_date + 5) $$, pg_temp.post_id('Pgtap samenwerking')),
	'an editor makes it a paid partnership'
);
select throws_ok(
	format($$ update public.posts set status = 'published' where id = %s $$, pg_temp.post_id('Pgtap samenwerking')),
	'42501', null, 'an editor publishes only through publish_post'
);

select pg_temp.sign_out();
set local role anon;
select is(
	(select count(*)::int from public.posts where title = 'Pgtap samenwerking'),
	0, 'the site never reads a concept post'
);
reset role;

select pg_temp.sign_in('co_editor');
insert into public.posts (kind, title) values ('news', 'Pgtap leeg');
select throws_ok(
	format($$ select public.publish_post(%s, 'pgtap-leeg') $$, pg_temp.post_id('Pgtap leeg')),
	'23514', null, 'a post without a photo and a description is not published'
);
select lives_ok(
	format($$ select public.publish_post(%s, 'pgtap-samenwerking') $$, pg_temp.post_id('Pgtap samenwerking')),
	'the editor publishes the post'
);
update public.post_partnerships set amount_cents = 20000 where post_id = pg_temp.post_id('Pgtap samenwerking');
select lives_ok(
	format($$ select public.publish_post(%s, 'iets-anders') $$, pg_temp.post_id('Pgtap samenwerking')),
	'and publishes it again after changing the amount'
);
reset role;
select results_eq(
	$$ select count(*)::int, max(amount_cents) from public.incomes where source = 'Pgtap partner' and kind = 'sponsor' $$,
	$$ values (1, 20000) $$,
	'one income per partnership in Geld, with the latest amount'
);
select is(
	(select slug from public.posts where title = 'Pgtap samenwerking'),
	'pgtap-samenwerking', 'the address stays what it was the first time'
);

set local role anon;
select is(
	(select count(*)::int from public.posts where title = 'Pgtap samenwerking'),
	1, 'the site reads a published post'
);
select is(
	(select count(*)::int from public.post_partnerships where post_id = pg_temp.post_id('Pgtap samenwerking')),
	1, 'the site reads that it is a partnership and its last day'
);
select throws_ok(
	$$ select amount_cents from public.post_partnerships $$,
	'42501', null, 'the site never reads the amount'
);
reset role;

select pg_temp.sign_in('co_member');
select is(
	(select count(*)::int from public.post_partnerships),
	0, 'a member without Inhoud reads no partnership'
);

-- The day after the last day, the daily job takes it offline.
select pg_temp.sign_out();
update public.post_partnerships set live_until = current_date - 2 where post_id = pg_temp.post_id('Pgtap samenwerking');
select private.end_expired_posts();
select is(
	(select status::text from public.posts where title = 'Pgtap samenwerking'),
	'ended', 'after its last day a partnership is offline'
);


-- ---------------------------------------------------------------------------------------------------
-- Media and names
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_member');
select throws_ok(
	$$ insert into public.media (path, file_name) values ('pgtap.jpg', 'pgtap.jpg') $$,
	'42501', null, 'a member adds no media'
);
select is((select count(*)::int from public.media), 0, 'a member reads no media');
select is((select count(*)::int from public.content_people(array[pg_temp.page_id()])), 0, 'a member gets no names');

select pg_temp.sign_in('co_editor');
select lives_ok(
	$$ insert into public.media (path, file_name, alt) values ('pgtap.jpg', 'pgtap.jpg', 'Een test') $$,
	'an editor adds media'
);

select * from finish();

rollback;
