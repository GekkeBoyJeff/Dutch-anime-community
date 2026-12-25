-- pgTAP tests for Inhoud: pages and their versions, approval, posts and paid partnerships, media, the menu bar and
-- footer per page, and addresses of more parts.

begin;
\ir test_people.psql

select plan(145);

-- ---------------------------------------------------------------------------------------------------
-- Test people and Home, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('co_member');
select pg_temp.make_member('co_yakuza', 'yakuza');
select pg_temp.make_member('co_editor', 'stand_staff', 'editor');
select pg_temp.make_member('co_developer', 'stand_staff', 'web_developer');
select pg_temp.make_member('co_head_yakuza', 'head_yakuza');
select pg_temp.make_member('co_oyabun', 'oyabun');

-- Home, which may never be removed. A fresh database has no pages, so the test makes it unless it is already there.
insert into public.pages (path, title)
select '/', 'Home'
where not exists (select 1 from public.pages where path = '/');

savepoint shared_setup;

-- ===================================================================================================
-- Inhoud: what the site (anon) reads (live pages and published posts, never a concept, never the amount of a
-- partnership); who reads and writes pages, versions, posts, partnerships and media; that only the web developer adds
-- and removes pages; that editors add, arrange, hide and change blocks; that a page never goes live without the web
-- developer's approval (send, send back, approve), and never unseen; that publishing a paid partnership makes exactly
-- one income in Geld; and that an ended partnership goes offline. No block or partner holds a javascript: link.
-- ===================================================================================================

-- A page with a live version of two blocks, made as the owner.
insert into public.pages (path, title) values ('/pgtap-pagina', 'Pgtap pagina');
insert into public.page_versions (page_id, blocks, status)
select id, '[{"id": "a", "block": "PageHeader", "props": {"title": "Oud"}}, {"id": "b", "block": "Questions", "props": {"title": "Vragen."}}]', 'live'
from public.pages where path = '/pgtap-pagina';
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-pagina'
) where path = '/pgtap-pagina';

-- The ids of test rows. Security definer, so they find the row whoever is signed in; RLS would hide it from most.
create function pg_temp.page_id()
returns bigint
language sql
security definer
as $$
	select id from public.pages where path = '/pgtap-pagina';
$$;

create function pg_temp.page_open_version_id()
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

-- A post's paid partnership as the database holds it: "<amount> <last day>", or null.
create function pg_temp.partnership_of(post_title text)
returns text
language sql
security definer
as $$
	select partnership.amount_cents || ' ' || partnership.live_until
	from public.post_partnerships as partnership join public.posts as post on post.id = partnership.post_id
	where post.title = post_title;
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
	(select status::text from public.page_versions where id = pg_temp.page_open_version_id()),
	'draft', 'a new version is a draft'
);
select is(
	(select title || ' ' || path from public.page_versions where id = pg_temp.page_open_version_id()),
	'Pgtap pagina /pgtap-pagina', 'a new version starts with the settings of the page'
);
select throws_ok(
	format($$ insert into public.page_versions (page_id, blocks) values (%s, '[{"id": "a", "block": "PageHeader", "props": {}}, {"id": "b", "block": "Questions", "props": {}}]') $$, pg_temp.page_id()),
	'23505', null, 'a page has one open version'
);
select lives_ok(
	format($$ update public.page_versions set blocks = blocks || '[{"id": "c", "block": "ClosingCall", "props": {"title": "Kom erbij."}}]' where id = %s $$, pg_temp.page_open_version_id()),
	'an editor adds a block the editor knows'
);
select throws_ok(
	format($$ update public.page_versions set blocks = blocks || '[{"id": "a", "block": "ClosingCall", "props": {}}]' where id = %s $$, pg_temp.page_open_version_id()),
	'23514', null, 'two blocks never share an id'
);
select throws_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,extra}', '1') where id = %s $$, pg_temp.page_open_version_id()),
	'23514', null, 'a block holds only its id, its name, its props and hidden'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_build_array(blocks -> 1, blocks -> 0, blocks -> 2) where id = %s $$, pg_temp.page_open_version_id()),
	'an editor moves a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,hidden}', 'true') where id = %s $$, pg_temp.page_open_version_id()),
	'an editor hides a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,items}', '[{"id": "x", "title": "Een vraag?", "value": "Ja."}]') where id = %s $$, pg_temp.page_open_version_id()),
	'an editor adds an item to a list'
);
select throws_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,link}', '{"value": "Klik", "url": "javascript:alert(1)"}') where id = %s $$, pg_temp.page_open_version_id()),
	'23514', null, 'a javascript: link in a block is refused'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_build_array(blocks -> 1, blocks -> 0) where id = %s $$, pg_temp.page_open_version_id()),
	'an editor removes a block and moves one back'
);
select throws_ok(
	format($$ update public.page_versions set path = '/' where id = %s $$, pg_temp.page_open_version_id()),
	'23514', null, 'no page but Home takes the address /'
);
select throws_ok(
	format($$ update public.page_versions set status = 'live' where id = %s $$, pg_temp.page_open_version_id()),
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
	format($$ update public.page_versions set blocks = blocks || '[{"id": "c", "block": "ClosingCall", "props": {}}]' where id = %s $$, pg_temp.page_open_version_id()),
	'the web developer adds a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = blocks - 2 where id = %s $$, pg_temp.page_open_version_id()),
	'the web developer removes a block'
);
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,variant}', '"rules"') where id = %s $$, pg_temp.page_open_version_id()),
	'the web developer changes any prop of a block'
);
select throws_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,photo}', '{"src": "javascript:alert(1)"}') where id = %s $$, pg_temp.page_open_version_id()),
	'23514', null, 'the web developer cannot put a javascript: link in a block either'
);

-- ---------------------------------------------------------------------------------------------------
-- Approval: send, send back, send again, approve
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('co_editor');
select throws_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.page_open_version_id()),
	'42501', null, 'an editor approves nothing'
);

select pg_temp.sign_in('co_head_yakuza');
select throws_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.page_open_version_id()),
	'42501', null, 'the hoofd yakuza approves no page: only the web developer does'
);

select pg_temp.sign_in('co_yakuza');
select throws_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.page_open_version_id()),
	'42501', null, 'a yakuza (Inhoud read) sends nothing for approval'
);

select pg_temp.sign_in('co_editor');
select lives_ok(
	format($$ select public.send_page_for_approval(%s, 'Nieuwe kop.') $$, pg_temp.page_open_version_id()),
	'an editor sends the draft for approval'
);
select is(
	(select status::text from public.page_versions where id = pg_temp.page_open_version_id()),
	'waiting', 'the version waits'
);
select is(pg_temp.notification_count('co_developer', 'Pgtap pagina wacht op je'), 1, 'the web developer gets a notification');
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{1,props,intro}', '"Nog even bijgewerkt."') where id = %s $$, pg_temp.page_open_version_id()),
	'the editor keeps editing while it waits'
);
select is(
	(select status::text from public.page_versions where id = pg_temp.page_open_version_id()),
	'waiting', 'and it still waits'
);
select is(pg_temp.live_title(), 'Oud', 'while it waits the page stays as it was');

select pg_temp.sign_in('co_developer');
select throws_ok(
	format($$ select public.return_page_version(%s, '  ') $$, pg_temp.page_open_version_id()),
	'23514', null, 'sending back needs a word'
);
select lives_ok(
	format($$ select public.return_page_version(%s, 'Korter graag.') $$, pg_temp.page_open_version_id()),
	'the web developer sends it back with a word'
);
select is(pg_temp.notification_count('co_editor', 'Pgtap pagina is teruggestuurd'), 1, 'the editor hears it was sent back');
select is(pg_temp.live_title(), 'Oud', 'sent back, the page stays as it was');

select pg_temp.sign_in('co_editor');
select lives_ok(
	format($$ update public.page_versions set blocks = jsonb_set(blocks, '{0,props,title}', '"Korter"') where id = %s $$, pg_temp.page_open_version_id()),
	'the editor changes a version that was sent back'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.page_open_version_id()),
	'and sends it again'
);

select pg_temp.sign_in('co_developer');
select throws_ok(
	format($$ select public.approve_page_version(%s, now() - interval '1 hour') $$, pg_temp.page_open_version_id()),
	'PT409', null, 'approving refuses a version that changed after the web developer looked at it'
);
select lives_ok(
	format(
		$$ select public.approve_page_version(%s, (select edited_at from public.page_versions where id = %s)) $$,
		pg_temp.page_open_version_id(), pg_temp.page_open_version_id()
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
-- Paid partnerships as the post editor saves them: who adds, changes and removes one, and what no member sets
-- ---------------------------------------------------------------------------------------------------

-- A post with a partner for each rank and role with edit access to Inhoud.
insert into public.posts (kind, title, is_with_partner, partner_name)
select 'news', 'Pgtap betaald ' || handle, true, 'Pgtap betaalde partner'
from unnest(array['co_editor', 'co_developer', 'co_head_yakuza', 'co_oyabun']) as handle;

-- The editor's save: an insert that does nothing when the post already has a partnership, then the update of the
-- amount and the last day; switched off, a delete.
select pg_temp.sign_in('co_editor');
select lives_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_editor')),
	'an editor adds a paid partnership'
);
select lives_ok(
	format($$ update public.post_partnerships set amount_cents = 17550, live_until = '2027-02-14' where post_id = %s $$, pg_temp.post_id('Pgtap betaald co_editor')),
	'an editor changes its amount and last day'
);
select is(pg_temp.partnership_of('Pgtap betaald co_editor'), '17550 2027-02-14', 'and the partnership holds them');
delete from public.post_partnerships where post_id = pg_temp.post_id('Pgtap betaald co_editor');
select is(pg_temp.partnership_of('Pgtap betaald co_editor'), null, 'an editor removes a paid partnership');

select pg_temp.sign_in('co_developer');
select lives_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_developer')),
	'the web developer adds a paid partnership'
);
select lives_ok(
	format($$ update public.post_partnerships set amount_cents = 17550, live_until = '2027-02-14' where post_id = %s $$, pg_temp.post_id('Pgtap betaald co_developer')),
	'the web developer changes its amount and last day'
);
select is(pg_temp.partnership_of('Pgtap betaald co_developer'), '17550 2027-02-14', 'and the partnership holds them');
delete from public.post_partnerships where post_id = pg_temp.post_id('Pgtap betaald co_developer');
select is(pg_temp.partnership_of('Pgtap betaald co_developer'), null, 'the web developer removes a paid partnership');

select pg_temp.sign_in('co_head_yakuza');
select lives_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_head_yakuza')),
	'the hoofd yakuza adds a paid partnership'
);
select lives_ok(
	format($$ update public.post_partnerships set amount_cents = 17550, live_until = '2027-02-14' where post_id = %s $$, pg_temp.post_id('Pgtap betaald co_head_yakuza')),
	'the hoofd yakuza changes its amount and last day'
);
select is(pg_temp.partnership_of('Pgtap betaald co_head_yakuza'), '17550 2027-02-14', 'and the partnership holds them');
delete from public.post_partnerships where post_id = pg_temp.post_id('Pgtap betaald co_head_yakuza');
select is(pg_temp.partnership_of('Pgtap betaald co_head_yakuza'), null, 'the hoofd yakuza removes a paid partnership');

select pg_temp.sign_in('co_oyabun');
select lives_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_oyabun')),
	'the oyabun adds a paid partnership'
);
select lives_ok(
	format($$ update public.post_partnerships set amount_cents = 17550, live_until = '2027-02-14' where post_id = %s $$, pg_temp.post_id('Pgtap betaald co_oyabun')),
	'the oyabun changes its amount and last day'
);
select is(pg_temp.partnership_of('Pgtap betaald co_oyabun'), '17550 2027-02-14', 'and the partnership holds them');
delete from public.post_partnerships where post_id = pg_temp.post_id('Pgtap betaald co_oyabun');
select is(pg_temp.partnership_of('Pgtap betaald co_oyabun'), null, 'the oyabun removes a paid partnership');

-- When the post already has one, the insert leaves it alone and the update after it decides: two editors who save at
-- once end in one row, with the values of the last.
select pg_temp.sign_in('co_editor');
insert into public.post_partnerships (post_id, amount_cents, live_until) values (pg_temp.post_id('Pgtap betaald co_editor'), 15000, '2027-01-31');
select pg_temp.sign_in('co_developer');
select lives_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 99900, '2027-12-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_editor')),
	'a second insert for a post with a partnership does nothing'
);
select is(pg_temp.partnership_of('Pgtap betaald co_editor'), '15000 2027-01-31', 'and leaves its amount and last day as they were');

-- A reader and a member without Inhoud add, change and remove none.
select pg_temp.sign_in('co_yakuza');
select throws_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_developer')),
	'42501', null, 'a yakuza (Inhoud read) adds no paid partnership'
);
update public.post_partnerships set amount_cents = 1, live_until = '2027-01-01' where post_id = pg_temp.post_id('Pgtap betaald co_editor');
delete from public.post_partnerships where post_id = pg_temp.post_id('Pgtap betaald co_editor');
select is(pg_temp.partnership_of('Pgtap betaald co_editor'), '15000 2027-01-31', 'nor changes or removes one');

select pg_temp.sign_in('co_member');
select throws_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do nothing $$, pg_temp.post_id('Pgtap betaald co_developer')),
	'42501', null, 'a member without Inhoud adds no paid partnership'
);
update public.post_partnerships set amount_cents = 1, live_until = '2027-01-01' where post_id = pg_temp.post_id('Pgtap betaald co_editor');
delete from public.post_partnerships where post_id = pg_temp.post_id('Pgtap betaald co_editor');
select is(pg_temp.partnership_of('Pgtap betaald co_editor'), '15000 2027-01-31', 'nor changes or removes one');

-- No member moves a partnership to another post or sets its income: the column grants are the same for every signed-in
-- member, and only publish_post() books the income. So an upsert, which sets post_id again, is refused, also for a
-- post that has no partnership yet.
select pg_temp.sign_in('co_oyabun');
select throws_ok(
	format($$ update public.post_partnerships set post_id = %s where post_id = %s $$, pg_temp.post_id('Pgtap betaald co_developer'), pg_temp.post_id('Pgtap betaald co_editor')),
	'42501', null, 'no member moves a paid partnership to another post'
);
select throws_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until) values (%s, 15000, '2027-01-31') on conflict (post_id) do update set post_id = excluded.post_id, amount_cents = excluded.amount_cents, live_until = excluded.live_until $$, pg_temp.post_id('Pgtap betaald co_developer')),
	'42501', null, 'an upsert of a paid partnership is refused, as it sets post_id'
);
select throws_ok(
	format($$ update public.post_partnerships set income_id = null where post_id = %s $$, pg_temp.post_id('Pgtap betaald co_editor')),
	'42501', null, 'no member sets the income of a paid partnership'
);
select throws_ok(
	format($$ insert into public.post_partnerships (post_id, amount_cents, live_until, income_id) values (%s, 15000, '2027-01-31', null) $$, pg_temp.post_id('Pgtap betaald co_developer')),
	'42501', null, 'nor adds one with an income'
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

rollback to savepoint shared_setup;

-- ===================================================================================================
-- The menu bar and footer per page: Home always holds both, another page may hold its own or none (then it follows
-- Home); they get the checks of the blocks; the current item of the menu goes live on approval; the site reads them;
-- the record of its own kind is gone, and the web developer removes pages, never Home.
-- ===================================================================================================

-- Home, live with its menu bar and footer.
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

-- The open version of the page under test. Security definer, so it finds the row whoever is signed in.
create function pg_temp.own_menu_page_open_version_id()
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

select pg_temp.sign_in('co_editor');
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
	format($$ update public.page_versions set navigation = '[]' where id = %s $$, pg_temp.own_menu_page_open_version_id()),
	'23514', null, 'a menu bar is the props of Navigation, an object'
);
select throws_ok(
	format($$ update public.page_versions set navigation = '{"items": [{"value": "X", "url": "javascript:alert(1)"}]}' where id = %s $$, pg_temp.own_menu_page_open_version_id()),
	'23514', null, 'a link in the menu bar is never javascript:'
);
select throws_ok(
	format($$ update public.page_versions set footer = '{"about": {"dangerouslySetInnerHTML": {"__html": "<b>x</b>"}}}' where id = %s $$, pg_temp.own_menu_page_open_version_id()),
	'23514', null, 'the footer holds no raw HTML'
);
select throws_ok(
	format($$ update public.page_versions set active_menu_url = 'agenda' where id = %s $$, pg_temp.own_menu_page_open_version_id()),
	'23514', null, 'the current item is an address on the site'
);

-- ---------------------------------------------------------------------------------------------------
-- Its own menu bar and current item go live on approval, and the site reads them
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	format(
		$$ update public.page_versions set navigation = '{"brand": {"title": "Eigen", "src": "/media/dac-logo.svg"}, "items": [{"value": "Agenda", "url": "/agenda"}]}', active_menu_url = '/agenda' where id = %s $$,
		pg_temp.own_menu_page_open_version_id()
	),
	'an editor gives the page its own menu bar and chooses its current item'
);
select is(
	(select active_menu_url from public.pages where path = '/pgtap-eigen'),
	null, 'until it is approved the page has no current item'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.own_menu_page_open_version_id()),
	'the editor sends it'
);

select pg_temp.sign_in('co_developer');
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

select pg_temp.sign_in('co_developer');
delete from public.pages where path = '/pgtap-weg';
select is((select count(*)::int from public.pages where path = '/pgtap-weg'), 0, 'the web developer removes a page');
delete from public.pages where path = '/';
select is((select count(*)::int from public.pages where path = '/'), 1, 'but never Home');

select pg_temp.sign_in('co_editor');
delete from public.pages where path = '/pgtap-eigen';
select is((select count(*)::int from public.pages where path = '/pgtap-eigen'), 1, 'an editor removes no page');

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Addresses with more parts and the menu as data: an address may have more parts, but never one where the code has a
-- route of its own; a version is checked the same way and goes live with such an address; the menu's columns are gone
-- (the menu bar itself is tested in the group above).
-- ===================================================================================================

-- The open version of the page under test. Security definer, so it finds the row whoever is signed in.
create function pg_temp.nested_page_open_version_id()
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

select pg_temp.sign_in('co_developer');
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

select pg_temp.sign_in('co_editor');
select lives_ok(
	$$ insert into public.page_versions (page_id, blocks)
	select id, '[{"id": "a", "block": "PageHeader", "props": {"title": "Geschiedenis"}}]' from public.pages where title = 'Pgtap genest' $$,
	'an editor starts a version of the page'
);
select throws_ok(
	format($$ update public.page_versions set path = '/nieuws/geschiedenis' where id = %s $$, pg_temp.nested_page_open_version_id()),
	'23514', null, 'a version cannot move the page under /nieuws'
);
select lives_ok(
	format($$ update public.page_versions set path = '/pgtap-over/het-begin' where id = %s $$, pg_temp.nested_page_open_version_id()),
	'a version moves the page to another address of two parts'
);
select lives_ok(
	format($$ select public.send_page_for_approval(%s) $$, pg_temp.nested_page_open_version_id()),
	'the editor sends it'
);

select pg_temp.sign_in('co_developer');
select lives_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.nested_page_open_version_id()),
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
