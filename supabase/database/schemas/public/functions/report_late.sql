-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.report_late (
  target_event bigint,
  shift_start  timestamp with time zone,
  arrival      timestamp with time zone DEFAULT NULL::timestamp WITH time zone,
  note         text                     DEFAULT NULL::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_staff public.staff;
	event public.events;
	shift_end timestamptz;
	note_text text := left(nullif(trim(report_late.note), ''), 200);
begin
	select * into own_staff from public.staff
	where staff.event_id = target_event and staff.member_id = private.current_member_id();

	-- While the event team still deals out the roster nobody has a shift to be late for, and saying so would tell where
	-- they stand.
	if own_staff.id is not null and not private.is_roster_hidden(target_event) then
		select stretch.ends_at into shift_end
		from private.block_stretches(array(select entry.block_id from public.roster_entries as entry where entry.staff_id = own_staff.id)) as stretch
		where stretch.starts_at = shift_start;
	end if;

	if shift_end is null then
		raise exception 'report_late: that is not a shift of yours' using errcode = 'check_violation';
	end if;

	if shift_start <= now() then
		raise exception 'report_late: the shift has started' using errcode = 'check_violation';
	end if;

	if arrival <= shift_start or arrival >= shift_end then
		raise exception 'report_late: pick a moment during the shift' using errcode = 'check_violation';
	end if;

	if arrival is null then
		delete from public.late_arrivals where staff_id = own_staff.id and shift_starts_at = shift_start;

		if not found then
			return;
		end if;
	else
		insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at)
		values (own_staff.id, shift_start, arrival)
		on conflict (staff_id, shift_starts_at) do update set arrives_at = excluded.arrives_at, said_at = now();
	end if;

	select * into event from public.events where id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		event.created_by,
		'events',
		coalesce(member.display_name, member.discord_name) || case when arrival is null then ' is toch op tijd' else ' is later' end,
		case
			when arrival is null then private.dutch_time_span(shift_start, shift_end)
			else 'Rond ' || private.format_clock_time(arrival) || ' in plaats van ' || private.format_clock_time(shift_start)
		end || ' · ' || event.name || coalesce(' · “' || note_text || '”', ''),
		'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster'
	from public.members as member
	where member.id = own_staff.member_id and event.created_by is distinct from own_staff.member_id and event.created_by is not null;
end;
$function$;

GRANT ALL ON FUNCTION public.report_late(bigint, timestamp WITH time zone, timestamp WITH time zone, text) TO authenticated;