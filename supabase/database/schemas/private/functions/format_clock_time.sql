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