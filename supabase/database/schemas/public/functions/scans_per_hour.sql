-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.scans_per_hour (
  target_event bigint
)
  RETURNS TABLE (
    day   date,
    hour  integer,
    scans integer
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select
		(scan.scanned_at at time zone 'Europe/Amsterdam')::date,
		extract(hour from scan.scanned_at at time zone 'Europe/Amsterdam')::integer,
		count(*)::integer
	from public.scans as scan
	where scan.event_id = target_event
	group by 1, 2
	order by 1, 2;
$function$;

COMMENT ON FUNCTION public.scans_per_hour(bigint) IS 'The visits counted per hour on each day of a con. Security invoker: the policy on scans decides which scans it counts, all of them for the event team and the con''s own staff, only their own for any other member.';

GRANT ALL ON FUNCTION public.scans_per_hour(bigint) TO authenticated;