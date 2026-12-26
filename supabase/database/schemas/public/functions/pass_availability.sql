-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.pass_availability (
  target_event bigint,
  days         jsonb,
  note         text   DEFAULT NULL::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_staff_id bigint;
begin
	select staff.id into own_staff_id
	from public.staff
	where staff.event_id = target_event and staff.member_id = private.current_member_id();

	if own_staff_id is null then
		raise exception 'pass_availability: you are not on this con''s staff' using errcode = 'insufficient_privilege';
	end if;

	if public.roster_phase(target_event) <> 'passing' then
		raise exception 'pass_availability: the event team is dealing out the roster' using errcode = 'check_violation';
	end if;

	insert into public.staff_days (staff_id, day_id, can_come, available_from, available_until)
	select own_staff_id, con_day.id, passed.can_come, passed.available_from, passed.available_until
	from jsonb_to_recordset(days) as passed (day_id bigint, can_come boolean, available_from time, available_until time)
	join public.con_edition_days as con_day on con_day.id = passed.day_id and con_day.event_id = target_event
	on conflict (staff_id, day_id) do update
	set can_come = excluded.can_come, available_from = excluded.available_from, available_until = excluded.available_until;

	insert into public.staff_availability (staff_id, note)
	values (own_staff_id, nullif(trim(pass_availability.note), ''))
	on conflict (staff_id) do update set note = excluded.note, passed_at = now();
end;
$function$;

GRANT ALL ON FUNCTION public.pass_availability(bigint, jsonb, text) TO authenticated;