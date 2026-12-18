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