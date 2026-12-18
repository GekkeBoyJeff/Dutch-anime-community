CREATE FUNCTION public.roster_phase (
  target_event bigint
)
  RETURNS text
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select case
		when edition.team_fills_roster and edition.roster_sent_at is null then
			case when not has_begun and not is_closed then 'passing' else 'dealing' end
		when has_begun then 'on_the_day'
		when edition.team_fills_roster or is_closed then 'fixed'
		else 'open'
	end
	from public.con_editions as edition
	cross join lateral (
		select
			coalesce((now() at time zone 'Europe/Amsterdam')::date >= (
				select min(day.day) from public.con_edition_days as day where day.event_id = target_event
			), false) as has_begun,
			coalesce(now() > edition.signup_closes_at, false) as is_closed
	) as state
	where edition.event_id = target_event;
$function$;

GRANT ALL ON FUNCTION public.roster_phase(bigint) TO authenticated;