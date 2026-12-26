-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.has_unsafe_link (
  target jsonb,
  key    text  DEFAULT NULL::text
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select case jsonb_typeof(target)
		when 'object' then coalesce(
			(select bool_or(private.has_unsafe_link(child.value, child.key)) from jsonb_each(target) as child),
			false
		)
		when 'array' then coalesce(
			(select bool_or(private.has_unsafe_link(item.value, key)) from jsonb_array_elements(target) as item),
			false
		)
		when 'string' then (key ~* '(url|href|src)$' or key in ('logo', 'mascot', 'picture', 'poster', 'image'))
			and target #>> '{}' <> ''
			and target #>> '{}' !~* '^(https?://|/|#|mailto:)'
		else false
	end;
$function$;

COMMENT ON FUNCTION private.has_unsafe_link(jsonb,text) IS 'Whether a stored value holds, under a key that ends in url, href or src (in any case) or is logo, mascot, picture, poster or image, a text that is not empty and does not start with https://, http://, /, # or mailto: (in any case). A javascript: link would run code on the site, so check_page_version_change() refuses a version in which this finds such a text.';