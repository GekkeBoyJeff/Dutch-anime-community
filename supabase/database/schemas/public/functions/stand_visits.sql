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

GRANT ALL ON FUNCTION public.stand_visits(bigint[]) TO authenticated;