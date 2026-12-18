CREATE FUNCTION public.my_next_con()
  RETURNS TABLE (
    event_id        bigint,
    event_name      text,
    convention_name text,
    short_name      text,
    colour          public.convention_colour,
    starts_at       timestamp with time zone,
    ends_at         timestamp with time zone,
    place           text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		coalesce(convention.colour, 'plum'),
		event.starts_at,
		coalesce(event.ends_at, event.starts_at),
		event.place
	from public.events as event
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where event.kind = 'con'
		and event.status = 'published'
		and coalesce(event.ends_at, event.starts_at) >= now()
		and not exists (
			select 1
			from public.scans as scan
			where scan.event_id = event.id and scan.member_id = (select private.current_member_id())
		)
	order by event.starts_at, event.id
	limit 1;
$function$;

GRANT ALL ON FUNCTION public.my_next_con() TO authenticated;