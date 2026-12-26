-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.can_scan (
  target_event bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.events as event
		where event.id = target_event
			and event.status = 'published'
			and (
				(
					event.kind = 'con'
					and private.con_day_at(event.id, now()) is not null
					and (private.access_level('apps') = 'edit' or private.is_con_staff(event.id))
				)
				or (
					event.kind = 'meetup'
					and (now() at time zone 'Europe/Amsterdam')::date
						between (event.starts_at at time zone 'Europe/Amsterdam')::date
						and (coalesce(event.ends_at, event.starts_at) at time zone 'Europe/Amsterdam')::date
					and (private.access_level('apps') = 'edit' or private.access_level('events') = 'edit')
				)
			)
	);
$function$;

COMMENT ON FUNCTION private.can_scan(bigint) IS 'Whether the signed-in member may scan at an event now: at a published con on one of its days, for whoever may change Apps or is on the con''s staff; at a published meetup from its first to its last day, for whoever may change Apps or the event team. The functions of the scanner ask it, and count, show or take back nothing for anyone else.';