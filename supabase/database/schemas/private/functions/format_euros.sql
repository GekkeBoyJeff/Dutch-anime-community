-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.format_euros (
  cents integer
)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select '€ ' || translate(to_char(cents / 100.0, 'FM999,999,990.00'), ',.', '.,');
$function$;