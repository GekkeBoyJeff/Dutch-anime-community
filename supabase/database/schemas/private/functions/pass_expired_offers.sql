CREATE FUNCTION private.pass_expired_offers()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	expired public.signups;
	event_name text;
	next_name text;
begin
	for expired in
		select * from public.signups
		where status = 'offered' and offer_expires_at <= now()
		order by event_id, offer_expires_at
	loop
		select name into event_name from public.events where id = expired.event_id for update;

		delete from public.signups where id = expired.id;

		next_name := private.fill_open_spots(expired.event_id);

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			expired.member_id,
			'waitlist',
			'Je 24 uur voor ' || event_name || ' zijn om',
			case
				when next_name is null then 'Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.'
				else 'Je nam de plek niet op tijd. Je plek ging naar ' || next_name || '.'
			end,
			private.event_page_url(expired.event_id),
			expired.event_id
		);
	end loop;
end;
$function$;