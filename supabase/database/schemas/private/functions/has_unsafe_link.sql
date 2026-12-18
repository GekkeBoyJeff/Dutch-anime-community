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