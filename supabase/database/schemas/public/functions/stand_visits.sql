-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.stand_visits (
  event_ids bigint[]
)
  RETURNS TABLE (
    event_id bigint,
    visits   integer
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select event.id, count(scan.id)::integer
	from public.events as event
	left join public.scans as scan on scan.event_id = event.id
	where event.id = any(event_ids)
		and private.current_member_id() is not null
		and event.kind = 'con'
		and (event.status = 'published' or private.access_level('events') = 'edit')
		and coalesce(event.ends_at, event.starts_at) < now()
	group by event.id;
$function$;

COMMENT ON FUNCTION public.stand_visits(bigint[]) IS 'The number of stand visits of each con that is over, for someone signed in and only for cons they may see. Security definer because a member reads only their own scans unless they are on the con''s staff or the event team; it hands out only a number per con, never a row or a name.';

GRANT ALL ON FUNCTION public.stand_visits(bigint[]) TO authenticated;