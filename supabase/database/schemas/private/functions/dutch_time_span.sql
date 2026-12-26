-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.dutch_time_span (
  starts_at timestamp with time zone,
  ends_at   timestamp with time zone
)
  RETURNS text
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select (array['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'])[
			extract(dow from starts_at at time zone 'Europe/Amsterdam')::integer + 1
		]
		|| ' ' || private.format_clock_time(starts_at)
		|| ' – ' || private.format_clock_time(ends_at);
$function$;