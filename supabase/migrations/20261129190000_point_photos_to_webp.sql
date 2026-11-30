-- The photos and the Amelia pictures in public/media are WebP files now: the same pictures at a fraction of the size, so
-- a page loads faster. The old .jpg and .png files are gone, but pages, their menu bar and footer, the media library and
-- posts still name them. This points every one of them at the new name.

-- The new name of a stored text: each replaced file name becomes its .webp name, the rest stays as it is. Only for this
-- migration; it is dropped at the end.
create function private.point_to_webp(stored text)
returns text
language sql
immutable
set search_path = ''
as $$
	select regexp_replace(
		regexp_replace(stored, '(amelia-(gluurt|knuffel|portret|zwaait))\.png', '\1.webp', 'g'),
		'(dac-meetup|dac-stand|dcc-2023-collage|dcc-2024-groep|hmia-2024-groep|spelletjesmiddag)\.jpg', '\1.webp', 'g'
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Every page version, history included
-- ---------------------------------------------------------------------------------------------------

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show these pages as changed today. Nobody edited anything, so the check is off during the change.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.point_to_webp(blocks::text)::jsonb
where blocks::text <> private.point_to_webp(blocks::text);

update public.page_versions
set navigation = private.point_to_webp(navigation::text)::jsonb
where navigation::text <> private.point_to_webp(navigation::text);

alter table public.page_versions enable trigger check_page_version_change;


-- ---------------------------------------------------------------------------------------------------
-- 2. The media library and the posts
-- ---------------------------------------------------------------------------------------------------

update public.media
set
	path = private.point_to_webp(path),
	file_name = private.point_to_webp(file_name)
where path <> private.point_to_webp(path);

-- touch_post would set updated_at, and the post would show "opgeslagen" at the time of this change.
alter table public.posts disable trigger touch_post;

update public.posts
set photo_path = private.point_to_webp(photo_path)
where photo_path <> private.point_to_webp(photo_path);

alter table public.posts enable trigger touch_post;

drop function private.point_to_webp(text);
