-- A photo of "Inhoud › Media" that a page or a post still shows can no longer be removed. Until now "Verwijderen" took
-- the row and its file away while a page or a post pointed at it, and the site then showed an empty picture. Now the
-- database refuses to remove the row as a whole and says so, and the dashboard asks media_uses() where the photo is,
-- so the editor takes it out there first. The bucket keeps the file and its widths by the same check, so a call to the
-- Storage API cannot remove them either.
--
-- A page counts with its live version and its open one (being edited, waiting for approval or sent back): in its
-- blocks, its menu bar, its footer and its share picture. The versions a page replaced do not count: they are the
-- page's history, and a photo nobody shows any more may go, even if an old version can be put back. A post counts in
-- every status (a draft, on the site, offline): its photo on top, the photos of a thank-you post and a partner's logo.
-- The text of a post holds no pictures.


-- ---------------------------------------------------------------------------------------------------
-- 1. Where a photo is used
-- ---------------------------------------------------------------------------------------------------

-- The pages and posts that show a photo, by the path of its row: what refuses its removal and the removal of its files,
-- and what media_uses() lists for the dashboard. A post and a page's share picture store the photo's path ("3f2a….webp"
-- in the bucket, or "/media/dac-stand.webp" for a file of the site itself); a photo field of a block, the menu bar or
-- the footer stores its address, which ends in that path (https://…/storage/v1/object/public/media/3f2a….webp), at
-- any depth. So a version shows the photo when the path stands anywhere in its text. strpos, not like: a path may hold
-- "_", which like takes for any character. Its callers may open "Inhoud", so they read every page, version and post
-- through RLS.
create function private.find_media_uses(media_path text)
returns table (kind text, id bigint, title text)
language sql
stable
set search_path = ''
as $$
	select 'page', page.id, page.title
	from public.pages as page
	where exists (
		select 1
		from public.page_versions as version
		where version.page_id = page.id
			and version.status in ('draft', 'waiting', 'returned', 'live')
			and strpos(concat(version.blocks, version.navigation, version.footer, version.share_image_path), media_path) > 0
	)
	union all
	select 'post', post.id, post.title
	from public.posts as post
	where media_path in (post.photo_path, post.partner_logo_path) or media_path = any (post.photo_paths);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. A photo in use stays
-- ---------------------------------------------------------------------------------------------------

-- Trigger on media: refuses to remove a photo a page or a post shows. The rule on the bucket below keeps its files
-- anyway; this says it out loud, because a row a policy leaves out is skipped without a word. The error stops the whole
-- delete, and its code is the one of a row another row still points at, which the dashboard reads to show where the
-- photo is used.
create function private.refuse_removing_used_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	if exists (select 1 from private.find_media_uses(old.path)) then
		raise exception 'This photo is still on a page or a post; take it out there first'
			using errcode = 'foreign_key_violation';
	end if;

	return old;
end;
$$;

create trigger refuse_removing_used_media
before delete on public.media
for each row execute function private.refuse_removing_used_media();

-- Its files stay in the bucket too, also for a call to the Storage API that goes past the row. Each width of a photo is
-- a file of its own, named after the original with "-<width>" before the extension (src/lib/imageWidths.mjs), and a
-- page or a post shows the original; a file in the bucket is named with a random UUID, whose last part has twelve
-- characters, so a dash with one to five digits before the extension is always a width. The dashboard removes the row
-- first, which the trigger refuses while the photo is in use, and the files after it, which nothing shows by then.
drop policy "Inhoud removes media files" on storage.objects;

create policy "Inhoud removes media files no page or post shows"
on storage.objects for delete
to authenticated
using (
	bucket_id = 'media'
	and (select private.access_level('content')) = 'edit'
	and not exists (select 1 from private.find_media_uses(regexp_replace(name, '-[0-9]{1,5}(\.[a-z0-9]+)$', '\1')))
);


-- ---------------------------------------------------------------------------------------------------
-- 3. Where a photo is used, for the dashboard
-- ---------------------------------------------------------------------------------------------------

-- RPC: the pages and posts that show one photo of the media library, for "Verwijderen" in "Inhoud › Media": what it is
-- (page or post), its id for the link to its editor, and its title, pages first and each kind by title. It runs as the
-- caller, so only who may open "Inhoud" reads the photo's row and gets an answer; anyone else gets none.
create function public.media_uses(target_media bigint)
returns table (kind text, id bigint, title text)
language sql
stable
set search_path = ''
as $$
	select uses.kind, uses.id, uses.title
	from public.media as media
	cross join lateral private.find_media_uses(media.path) as uses
	where media.id = target_media
	order by uses.kind, uses.title;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.find_media_uses(text),
	private.refuse_removing_used_media(),
	public.media_uses(bigint)
from public, anon, authenticated, service_role;

-- The trigger, the rule on the bucket's files and media_uses() run as the signed-in member, so the helper they call
-- must be executable by authenticated.
grant execute on function
	private.find_media_uses(text),
	public.media_uses(bigint)
to authenticated;
