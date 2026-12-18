CREATE FUNCTION private.receipts_kept_from()
  RETURNS date
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select (date_trunc('year', (now() at time zone 'Europe/Amsterdam')::date) - interval '2 years')::date;
$function$;