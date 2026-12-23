-- The logo of a convention: Cons uploads it beside the convention's name in "Nieuwe conventie" and "Aanpassen", and the
-- dashboard shows it wherever the convention stands, in place of the square with its short name in its colour.
--
-- 1. conventions.logo_path: where the logo is in its bucket, empty for a convention without one.
-- 2. The bucket convention-logos. It is public, because a logo is no secret and an edition without a photo of its own
--    is to show it in the agenda on the site, served straight from Storage. Only Cons uploads and removes logos.


-- ---------------------------------------------------------------------------------------------------
-- 1. The logo of a convention
-- ---------------------------------------------------------------------------------------------------

alter table public.conventions
	add column logo_path text check (char_length(logo_path) between 1 and 200);

-- Cons with edit access fills it in (the policies on conventions); select already covers every column.
grant insert (logo_path), update (logo_path) on public.conventions to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The files of the logos
-- ---------------------------------------------------------------------------------------------------

-- An SVG is allowed, as in the media bucket, because most logos are one: only Cons with edit access uploads, and the
-- dashboard shows it as a picture, in which a script never runs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
	'convention-logos',
	'convention-logos',
	true,
	5242880,
	array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
);

-- An upload reads its own row back, and so does a removal.
create policy "Cons reads the files of logos"
on storage.objects for select
to authenticated
using (bucket_id = 'convention-logos' and (select private.access_level('cons')) = 'edit');

create policy "Cons uploads the files of logos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'convention-logos' and (select private.access_level('cons')) = 'edit');

create policy "Cons removes the files of logos"
on storage.objects for delete
to authenticated
using (bucket_id = 'convention-logos' and (select private.access_level('cons')) = 'edit');
