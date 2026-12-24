-- pgTAP tests for the migration stop_checking_block_fields: an editor changes any prop of a block and adds any kind of
-- block, because the database no longer checks a version field by field. What still protects a page is checked here:
-- no block holds raw HTML (whoever writes it), a tile has one of the colorsets, a link deep inside a block is safe,
-- and an editor still cannot approve a version. The functions of the old check are gone. Everything runs in one
-- transaction that is rolled back at the end; it makes its own people and page.

begin;
\ir test_people.psql

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- A test editor, a test web developer and a page, made as the database owner.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('sf_editor', 'stand_staff', 'editor');
select pg_temp.make_member('sf_developer', 'stand_staff', 'web_developer');

-- The page under test, live with a header and the questions.
insert into public.pages (path, title) values ('/pgtap-vrije-velden', 'Pgtap vrije velden');
insert into public.page_versions (page_id, blocks, status)
select id, '[{"id": "a", "block": "PageHeader", "props": {"title": "Oud"}}, {"id": "b", "block": "Questions", "props": {"title": "Vragen.", "items": [{"id": "x", "title": "Een vraag?", "value": "Ja."}]}}]', 'live'
from public.pages where path = '/pgtap-vrije-velden';
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-vrije-velden'
) where path = '/pgtap-vrije-velden';

-- The ids of test rows. Security definer, so they find the row whoever is signed in.
create function pg_temp.page_id()
returns bigint
language sql
security definer
as $$
	select id from public.pages where path = '/pgtap-vrije-velden';
$$;

create function pg_temp.open_version_id()
returns bigint
language sql
security definer
as $$
	select id from public.page_versions where page_id = pg_temp.page_id() and status in ('draft', 'waiting', 'returned');
$$;

-- Changes one value of the open version's blocks, at a path such as '{0,props,title}'.
create function pg_temp.set_value(path text, value text)
returns void
language plpgsql
as $$
begin
	execute format(
		'update public.page_versions set blocks = jsonb_set(blocks, %L, %L::jsonb) where id = %s',
		path, value, pg_temp.open_version_id()
	);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- An editor changes any prop and adds any block
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sf_editor');
select lives_ok(
	format(
		$$ insert into public.page_versions (page_id, blocks) select %s, blocks from public.page_versions where id = (select live_version_id from public.pages where id = %s) $$,
		pg_temp.page_id(), pg_temp.page_id()
	),
	'an editor starts a draft from the live blocks'
);
select lives_ok(
	$$ select pg_temp.set_value('{0,props,variant}', '"rules"') $$,
	'an editor changes a prop the editor shows no field for'
);
select lives_ok(
	$$ select pg_temp.set_value('{1,props,items,0,colorset}', '"dark"') $$,
	'and a key inside an item'
);
select lives_ok(
	format($$ update public.page_versions set blocks = blocks || '[{"id": "c", "block": "Mystery", "props": {"title": "Nieuw"}}]' where id = %s $$, pg_temp.open_version_id()),
	'an editor adds a block of any name'
);
select lives_ok(
	$$ select pg_temp.set_value('{0,props,title}', '"Over \"dangerouslySetInnerHTML\" gesproken"') $$,
	'a sentence may name the key of raw HTML'
);


-- ---------------------------------------------------------------------------------------------------
-- Still refused
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	$$ select pg_temp.set_value('{1,props,link}', '{"value": "Klik", "url": "/agenda", "dangerouslySetInnerHTML": {"__html": "<img src=x onerror=alert(1)>"}}') $$,
	'23514', null, 'a block holds no raw HTML'
);
select throws_ok(
	$$ select pg_temp.set_value('{1,props,colorset}', '"neon"') $$,
	'23514', null, 'a tile has no colour outside the colorsets'
);
select throws_ok(
	$$ select pg_temp.set_value('{1,props,items,0,link}', '{"value": "Klik", "url": "javascript:alert(1)"}') $$,
	'23514', null, 'a javascript: link inside an item is refused'
);
select throws_ok(
	format($$ select public.approve_page_version(%s) $$, pg_temp.open_version_id()),
	'42501', null, 'an editor still approves nothing'
);

select pg_temp.sign_in('sf_developer');
select throws_ok(
	$$ select pg_temp.set_value('{0,props,dangerouslySetInnerHTML}', '{"__html": "<b>x</b>"}') $$,
	'23514', null, 'the web developer stores no raw HTML either'
);


-- ---------------------------------------------------------------------------------------------------
-- The old check is gone
-- ---------------------------------------------------------------------------------------------------

reset role;
select set_config('request.jwt.claims', '', true);

select hasnt_function('private', 'is_field_change', array['jsonb', 'jsonb'], 'is_field_change is gone');
select hasnt_function('private', 'is_list_change', array['jsonb', 'jsonb', 'jsonb'], 'is_list_change is gone');
select hasnt_function('private', 'editable_paths', array['jsonb'], 'editable_paths is gone');
select hasnt_function('private', 'paths_hold_plain_values', array['jsonb', 'jsonb'], 'paths_hold_plain_values is gone');
select hasnt_function('private', 'paths_hold_word_lists', array['jsonb', 'jsonb'], 'paths_hold_word_lists is gone');
select hasnt_function('private', 'without_paths', array['jsonb', 'jsonb'], 'without_paths is gone');
select hasnt_function('private', 'is_known_block', array['text'], 'is_known_block is gone');
select hasnt_function('private', 'editable_block_fields', array['text'], 'editable_block_fields is gone');
select hasnt_function('private', 'is_approved_blocks', array['bigint', 'jsonb'], 'is_approved_blocks is gone');
select hasnt_function('private', 'block_ids', array['jsonb'], 'block_ids is gone');

select * from finish();

rollback;
