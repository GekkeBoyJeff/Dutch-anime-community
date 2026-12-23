-- "Ongedaan" in "Kaart scannen": a visit counted by mistake (the wrong card, a card counted twice by two scanners) is
-- taken back by whoever may scan at that event, on the day it was counted. The scan is removed, so the visit counts
-- nowhere (not on the visitor's card, not in "Vandaag", not on "Start"), and scanning the card again counts it anew.
--
-- - public.undo_visit(): removes today's scan of a member at an event, for whoever may scan there now
--   (private.can_scan()). A visit of an earlier day of the same con stays: the scanner only shows today's.


create function public.undo_visit(target_event bigint, target_member bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
	if not private.can_scan(target_event) then
		raise exception 'undo_visit: taking back a visit is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.scans
	where scans.event_id = target_event
		and scans.member_id = target_member
		and scans.scanned_on = (now() at time zone 'Europe/Amsterdam')::date;
end;
$$;

revoke all on function public.undo_visit(bigint, bigint) from public, anon, authenticated, service_role;
grant execute on function public.undo_visit(bigint, bigint) to authenticated;
