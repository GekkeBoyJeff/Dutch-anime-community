-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.pass_expired_offers()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	expired public.signups;
	event_name text;
	is_passed_on boolean;
begin
	for expired in
		select * from public.signups
		where status = 'offered' and offer_expires_at <= now()
		order by event_id, offer_expires_at
	loop
		select name into event_name from public.events where id = expired.event_id for update;

		delete from public.signups where id = expired.id;

		is_passed_on := private.fill_open_spots(expired.event_id);

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			expired.member_id,
			'waitlist',
			'Je 24 uur voor ' || event_name || ' zijn om',
			case
				when is_passed_on then 'Je nam de plek niet op tijd. Je plek ging naar de volgende op de wachtlijst.'
				else 'Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.'
			end,
			private.event_page_url(expired.event_id),
			expired.event_id
		);
	end loop;
end;
$function$;

COMMENT ON FUNCTION private.pass_expired_offers() IS 'Every offer whose 24 hours have passed: the member leaves the list and the next on the waiting list gets the offer. The member is told the spot went to the next on the waiting list, never to whom: who goes is for the event team. Run every 5 minutes by pg_cron; nobody else may call it.';