-- Anime Pictionary's own pictures: whoever may change Apps uploads a picture for a hint in the "Bibliotheek" when the
-- anime's wiki has no good one. The browser makes it small first (at most 800 pixels, in the widths the site shows
-- pictures in), so 1 MB only stops a file it could not read; svg is not allowed, because it can carry script. Public,
-- because the game shows the pictures to everyone who plays, like the pictures from the wiki. Nobody removes one, so a
-- hint never loses its picture, and an upload never replaces a file (the browser gives each a new random name).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pictionary-pictures', 'pictionary-pictures', true, 1048576, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Apps editors upload Pictionary pictures"
on storage.objects for insert
to authenticated
with check (
	bucket_id = 'pictionary-pictures'
	and (select private.access_level('apps')) = 'edit'
);
