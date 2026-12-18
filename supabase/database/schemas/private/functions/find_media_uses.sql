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
	where media_path in (post.photo_path, post.partner_logo_path) or media_path = any (post.photo_paths);
$function$;

GRANT ALL ON FUNCTION private.find_media_uses(text) TO authenticated;