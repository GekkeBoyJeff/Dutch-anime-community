-- A news post with a partner names it under its photo ("Samen met …", with their site), or in the yellow tag of a paid
-- partnership. The partner's card beside the text is gone, and with it the three things only that card showed: their
-- logo, one line about them and their button. Those columns go. find_media_uses() no longer looks for a logo first, so
-- a photo in Media that was a logo can be removed like any other photo nothing shows.

create or replace function private.find_media_uses(media_path text)
returns table (
	kind text,
	id bigint,
	title text
)
language sql
stable
set search_path to ''
as $function$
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

alter table public.posts
	drop column partner_logo_path,
	drop column partner_line,
	drop column partner_button;
