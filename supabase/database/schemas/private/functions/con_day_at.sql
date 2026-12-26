-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.con_day_at (
  target_event bigint,
  moment       timestamp with time zone
)
  RETURNS bigint
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select con_day.id
	from public.con_edition_days as con_day
	cross join (select (moment at time zone 'Europe/Amsterdam')::date as day) as today
	where con_day.event_id = target_event
		and (
			con_day.day = today.day
			or (
				con_day.day = today.day - 1
				and con_day.closes_at <= con_day.opens_at
				and moment < private.con_day_closes_at(con_day)
			)
		)
	order by con_day.day
	limit 1;
$function$;