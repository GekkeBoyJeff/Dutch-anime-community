-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.remind_staff (
  target_event bigint,
  target_staff bigint[]
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	event public.events;
	phase text;
	closes_at timestamptz;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'remind_staff: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published';
	phase := public.roster_phase(target_event);

	if event.id is null or phase not in ('open', 'passing') then
		raise exception 'remind_staff: the staff has nothing to choose now' using errcode = 'check_violation';
	end if;

	select signup_closes_at into closes_at from public.con_editions where event_id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		staff.member_id,
		'reminders',
		case when phase = 'open' then 'Kies je blokken voor ' else 'Geef door wanneer je kunt: ' end || event.name,
		case
			when closes_at is null then 'Dat kan tot de con begint.'
			else 'Dat kan tot ' || split_part(private.dutch_time_span(closes_at, closes_at), ' – ', 1) || '.'
		end,
		private.my_blocks_url(target_event)
	from public.staff
	where staff.event_id = target_event and staff.id = any (target_staff) and staff.member_id is not null;

	get diagnostics told = row_count;

	return told;
end;
$function$;

GRANT ALL ON FUNCTION public.remind_staff(bigint, bigint[]) TO authenticated;