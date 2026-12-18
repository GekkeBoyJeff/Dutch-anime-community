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

GRANT ALL ON FUNCTION private.is_page_address(text) TO authenticated;