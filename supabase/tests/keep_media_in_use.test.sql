-- pgTAP tests for keeping a photo in use (migration keep_media_in_use): media_uses() lists the pages and posts that show
-- a photo, not a page whose replaced version showed it, and only to whoever may open "Inhoud"; an editor never removes a
-- photo on a page's live version or in its open one (a list of a block, the menu bar, the footer, the share picture; a
-- draft, one sent back, one waiting for approval), nor one in a post (on top, among its photos, the partner's logo), and
-- a refused removal leaves the row; but removes one only a replaced version showed, or one nothing shows; the bucket
-- keeps the file and the widths of a photo in use, and lets an editor remove those of a photo nothing shows; and who may
-- call the functions. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(22);

-- ---------------------------------------------------------------------------------------------------
-- Test people, photos, pages and posts, made as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000004' || lpad(number::text, 2, '0'))::uuid, 'pgtap-kmu' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4400000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000004' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'kmu_editor', 'stand_staff'),
		(2, 'kmu_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'kmu_editor';

-- One photo per place it can be in: "/media/…" is a file of the site itself, the others are files in the bucket.
insert into public.media (path, file_name)
values
	('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp', 'live.jpg'),
	('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp', 'draft.jpg'),
	('cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp', 'menu.jpg'),
	('11111111-1111-4111-8111-111111111111.webp', 'footer.jpg'),
	('22222222-2222-4222-8222-222222222222.webp', 'share.jpg'),
	('44444444-4444-4444-8444-444444444444.webp', 'returned.jpg'),
	('55555555-5555-4555-8555-555555555555.webp', 'waiting.jpg'),
	('/media/pgtap-post.webp', 'post.jpg'),
	('33333333-3333-4333-8333-333333333333.svg', 'logo.jpg'),
	('dddddddd-dddd-4ddd-8ddd-dddddddddddd.webp', 'replaced.jpg'),
	('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.webp', 'unused.jpg');

insert into public.pages (path, title)
values ('/pgtap-media', 'Pgtap media'), ('/pgtap-returned', 'Pgtap returned'), ('/pgtap-waiting', 'Pgtap waiting');

-- The history of the first page: a replaced version with the photo "replaced" and the live one with "live" in a block.
insert into public.page_versions (page_id, blocks, status)
select page.id, version.blocks::jsonb, version.status::public.page_version_status
from public.pages as page,
	(
		values
			('[{"id": "a", "block": "MediaText", "props": {"media": {"src": "https://example.supabase.co/storage/v1/object/public/media/dddddddd-dddd-4ddd-8ddd-dddddddddddd.webp"}}}]', 'replaced'),
			('[{"id": "a", "block": "MediaText", "props": {"media": {"src": "https://example.supabase.co/storage/v1/object/public/media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp"}}}]', 'live')
	) as version (blocks, status)
where page.path = '/pgtap-media';

-- Its draft, with "draft" in a list of a block, "menu" in its menu bar, "footer" in its footer and "share" as its share
-- picture.
insert into public.page_versions (page_id, blocks, navigation, footer, share_image_path, status)
select id,
	'[{"id": "a", "block": "PhotoRow", "props": {"items": [{"media": {"src": "https://example.supabase.co/storage/v1/object/public/media/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp"}}]}}]',
	'{"featured": {"community": {"image": "https://example.supabase.co/storage/v1/object/public/media/cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp"}}}',
	'{"brand": {"src": "https://example.supabase.co/storage/v1/object/public/media/11111111-1111-4111-8111-111111111111.webp"}}',
	'22222222-2222-4222-8222-222222222222.webp',
	'draft'
from public.pages
where path = '/pgtap-media';

update public.pages set live_version_id = (
	select version.id from public.page_versions as version where version.page_id = pages.id and version.status = 'live'
) where path = '/pgtap-media';

-- Two pages that were never live: one sent back with "returned" in a block, one waiting for approval with "waiting".
insert into public.page_versions (page_id, blocks, status)
select page.id, version.blocks::jsonb, version.status::public.page_version_status
from public.pages as page
join (
	values
		('/pgtap-returned', '[{"id": "a", "block": "MediaText", "props": {"media": {"src": "https://example.supabase.co/storage/v1/object/public/media/44444444-4444-4444-8444-444444444444.webp"}}}]', 'returned'),
		('/pgtap-waiting', '[{"id": "a", "block": "MediaText", "props": {"media": {"src": "https://example.supabase.co/storage/v1/object/public/media/55555555-5555-4555-8555-555555555555.webp"}}}]', 'waiting')
) as version (path, blocks, status) on version.path = page.path;

-- A draft post with the site's own photo on top and a partner's logo, and a published one with the live page's photo
-- among its photos.
insert into public.posts (kind, title, photo_path, partner_logo_path)
values ('news', 'Pgtap concept', '/media/pgtap-post.webp', '33333333-3333-4333-8333-333333333333.svg');

insert into public.posts (kind, status, slug, title, photo_paths, published_at)
values ('thank_you', 'published', 'pgtap-bedankt', 'Pgtap bedankt', array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp'], now());

-- The files in the bucket, each with one width: of the photo on the live page, of the photo nothing shows, and of an
-- upload whose row was never saved.
insert into storage.objects (bucket_id, name)
values
	('media', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp'),
	('media', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-640.webp'),
	('media', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.webp'),
	('media', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee-640.webp'),
	('media', 'ffffffff-ffff-4fff-8fff-ffffffffffff.webp');

-- Removes files as whoever is signed in, and says how many went. Supabase refuses deletes from storage tables unless
-- this setting allows them for the test; RLS still decides which rows someone may remove.
create function pg_temp.remove(file_names text[])
returns integer
language plpgsql
as $$
declare
	removed integer;
begin
	perform set_config('storage.allow_delete_query', 'true', true);
	delete from storage.objects where bucket_id = 'media' and name = any (file_names);
	get diagnostics removed = row_count;
	return removed;
end;
$$;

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

create function pg_temp.media_id(name text)
returns bigint
language sql
security definer
as $$
	select id from public.media where file_name = name;
$$;


-- ---------------------------------------------------------------------------------------------------
-- Where a photo is used
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('kmu_editor');

select results_eq(
	format('select kind, title from public.media_uses(%s)', pg_temp.media_id('live.jpg')),
	$$values ('page', 'Pgtap media'), ('post', 'Pgtap bedankt')$$,
	'media_uses lists the page and the post that show a photo, pages first'
);
select is(
	(select uses.id from public.media_uses(pg_temp.media_id('draft.jpg')) as uses),
	(select id from public.pages where path = '/pgtap-media'),
	'with the id of the page, for the link to its editor'
);
select is_empty(
	format('select * from public.media_uses(%s)', pg_temp.media_id('replaced.jpg')),
	'and nothing for a photo only a replaced version shows'
);

select pg_temp.sign_in('kmu_member');
select is_empty(
	format('select * from public.media_uses(%s)', pg_temp.media_id('live.jpg')),
	'a member without access to Inhoud learns nothing'
);


-- ---------------------------------------------------------------------------------------------------
-- A photo in use stays
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('kmu_editor');

select throws_ok(
	$$ delete from public.media where file_name = 'live.jpg' $$,
	'23503', null, 'an editor does not remove a photo on the live version of a page'
);
select throws_ok(
	$$ delete from public.media where file_name = 'draft.jpg' $$,
	'23503', null, 'nor one in a list of a block of its draft'
);
select throws_ok(
	$$ delete from public.media where file_name = 'menu.jpg' $$,
	'23503', null, 'nor one in the menu bar of the draft'
);
select throws_ok(
	$$ delete from public.media where file_name = 'footer.jpg' $$,
	'23503', null, 'nor one in its footer'
);
select throws_ok(
	$$ delete from public.media where file_name = 'share.jpg' $$,
	'23503', null, 'nor its share picture'
);
select throws_ok(
	$$ delete from public.media where file_name = 'returned.jpg' $$,
	'23503', null, 'nor one on a page that was sent back'
);
select throws_ok(
	$$ delete from public.media where file_name = 'waiting.jpg' $$,
	'23503', null, 'nor one on a page that waits for approval'
);
select throws_ok(
	$$ delete from public.media where file_name = 'post.jpg' $$,
	'23503', null, 'nor the photo on top of a draft post, a file of the site itself'
);
select throws_ok(
	$$ delete from public.media where file_name = 'logo.jpg' $$,
	'23503', null, 'nor the logo of its partner'
);
select is(
	(select count(*)::int from public.media where file_name not in ('replaced.jpg', 'unused.jpg')),
	9,
	'a refused removal leaves the row as it was'
);
select lives_ok(
	$$ delete from public.media where file_name = 'replaced.jpg' $$,
	'but an editor removes a photo only a replaced version showed'
);
select lives_ok(
	$$ delete from public.media where file_name = 'unused.jpg' $$,
	'and one nothing shows'
);
select is(
	(select count(*)::int from public.media where file_name in ('replaced.jpg', 'unused.jpg')),
	0,
	'both are gone'
);


-- ---------------------------------------------------------------------------------------------------
-- Its files stay in the bucket
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.remove(array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp']),
	0,
	'an editor does not remove the file of a photo a page and a post show, past its row'
);
select is(
	pg_temp.remove(array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-640.webp']),
	0,
	'nor one of its widths'
);
select is(
	pg_temp.remove(array['eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.webp', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee-640.webp']),
	2,
	'but removes the file and the width of a photo nothing shows, once its row is gone'
);

select pg_temp.sign_in('kmu_member');
select is(
	pg_temp.remove(array['ffffffff-ffff-4fff-8fff-ffffffffffff.webp']),
	0,
	'a member without edit access to Inhoud removes no file'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- Who may call the functions
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.media_uses(bigint)', 'execute'),
			has_function_privilege(role, 'private.find_media_uses(text)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false)$$,
	'only a signed-in member calls media_uses and the helper it, the removal and the bucket ask'
);

select * from finish();

rollback;
