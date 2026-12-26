-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_page_address (
  address text
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select address ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$'
		and char_length(address) <= 80
		and address !~ '^/(dashboard|login|voorbeeld|e|enquete|account-verwijderd|media|downloads|404)(/|$)'
		and address !~ '^/(events|nieuws)/';
$function$;

COMMENT ON FUNCTION private.is_page_address(text) IS 'Whether an address can be a page: / or lower-case words and numbers with a hyphen between them, in parts split by a slash, at most 80 characters, never /dashboard, /login, /voorbeeld, /e, /enquete, /account-verwijderd, /media, /downloads or /404 or anything under them, and nothing under /events/ or /nieuws/. The site keeps all of those but /e for its own pages and files: the dashboard, sign-in, the editor''s preview, the survey at /enquete, the page after deleting an account, the media and downloads folders, the 404 page and the pages of events and posts; /e has no page on the site and is refused as well. The checks on pages and page_versions call it while a web developer adds a page or an editor changes a version, so it runs as them and authenticated may execute it.';

GRANT ALL ON FUNCTION private.is_page_address(text) TO authenticated;