-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.undo_visit (
  target_event  bigint,
  target_member bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if not private.can_scan(target_event) then
		raise exception 'undo_visit: taking back a visit is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.scans
	where scans.event_id = target_event
		and scans.member_id = target_member
		and scans.scanned_on >= coalesce(
			(select con_day.day from public.con_edition_days as con_day where con_day.id = private.con_day_at(target_event, now())),
			(now() at time zone 'Europe/Amsterdam')::date
		);
end;
$function$;

GRANT ALL ON FUNCTION public.undo_visit(bigint, bigint) TO authenticated;