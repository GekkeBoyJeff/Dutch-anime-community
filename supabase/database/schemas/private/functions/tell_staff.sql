-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.tell_staff (
  target_event bigint,
  member_ids   bigint[]
)
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	insert into public.notifications (member_id, kind, title, body, href)
	select
		member_id,
		'events',
		'Je staat in de staff van ' || event.name,
		case when edition.team_fills_roster then 'Geef door wanneer je kunt.' else 'Kies zelf je blokken.' end,
		private.my_blocks_url(event.id)
	from public.events as event
	join public.con_editions as edition on edition.event_id = event.id
	cross join unnest(member_ids) as member_id
	where event.id = target_event;
$function$;