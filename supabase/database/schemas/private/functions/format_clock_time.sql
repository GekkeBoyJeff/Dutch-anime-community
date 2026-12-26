-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.format_clock_time (
  moment timestamp with time zone
)
  RETURNS text
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select to_char(moment at time zone 'Europe/Amsterdam', 'FMHH24:MI');
$function$;