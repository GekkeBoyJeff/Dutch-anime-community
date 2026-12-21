-- A thank-you post shows three photos of its event and, behind "Alle 24 foto’s", every one of them in the photo viewer.
-- The site may not read the media library, so the post holds the address of each photo, as it held its three: the
-- limit goes from 3 to 100. The check that no address leads to another site or runs code (a scheme such as
-- javascript:) stays.

alter table public.posts drop constraint posts_photo_paths_check;

alter table public.posts add constraint posts_photo_paths_check
	check (cardinality(photo_paths) <= 100 and array_to_string(photo_paths, ' ') !~* '(^| )[a-z][a-z0-9+.-]*:');
