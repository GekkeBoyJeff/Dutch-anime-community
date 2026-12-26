-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.my_badges()
  RETURNS TABLE (
    event_id        bigint,
    event_name      text,
    convention_name text,
    short_name      text,
    colour          public.convention_colour,
    scanned_on      date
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
		min(scan.scanned_on)
	from public.scans as scan
	join public.events as event on event.id = scan.event_id
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where scan.member_id = (select private.current_member_id())
		and event.kind = 'con'
	group by event.id, convention.id
	order by min(scan.scanned_on) desc, event.id desc;
$function$;

COMMENT ON FUNCTION public.my_badges() IS 'One row per con where the signed-in member''s card was scanned, for their badges. Security definer because a member may not read conventions; it gives only what a badge shows, and only about the caller.';

GRANT ALL ON FUNCTION public.my_badges() TO authenticated;