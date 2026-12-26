-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.con_day_closes_at (
  con_day public.con_edition_days
)
  RETURNS timestamp WITH time zone
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select (
		con_day.day
		+ con_day.closes_at
		+ case when con_day.closes_at <= con_day.opens_at then interval '1 day' else interval '0' end
	) at time zone 'Europe/Amsterdam';
$function$;