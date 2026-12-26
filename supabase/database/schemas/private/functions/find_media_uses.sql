-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.find_media_uses (
  media_path text
)
  RETURNS TABLE (
    kind  text,
    id    bigint,
    title text
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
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
	where media_path = post.photo_path or media_path = any (post.photo_paths);
$function$;

COMMENT ON FUNCTION private.find_media_uses(text) IS 'The pages and posts that show a photo, by its path; a version a page replaced does not count. refuse_removing_used_media(), the rule on the files of the bucket media and media_uses() call it as the signed-in member, so authenticated may execute it, and its callers may open Inhoud, so they read every page, version and post through RLS.';

GRANT ALL ON FUNCTION private.find_media_uses(text) TO authenticated;