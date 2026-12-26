-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.send_event_reminders()
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select
		signup.member_id,
		'reminders',
		'Morgen: ' || event.name,
		'Om ' || private.format_clock_time(event.starts_at) || coalesce(' · ' || event.place, ''),
		private.event_page_url(event.id),
		event.id
	from public.events as event
	join public.signups as signup on signup.event_id = event.id and signup.status = 'signed_up'
	cross join lateral (select ((now() at time zone 'Europe/Amsterdam')::date + 1) as day) as tomorrow
	where event.status = 'published'
		and (
			(event.starts_at at time zone 'Europe/Amsterdam')::date = tomorrow.day
			or (
				event.is_weekly
				and (event.starts_at at time zone 'Europe/Amsterdam')::date < tomorrow.day
				and extract(isodow from event.starts_at at time zone 'Europe/Amsterdam') = extract(isodow from tomorrow.day)
			)
		);
$function$;