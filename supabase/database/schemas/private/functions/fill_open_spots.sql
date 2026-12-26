-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.fill_open_spots (
  target_event bigint
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	event public.events;
	taken integer;
	next_signup public.signups;
	has_offered_spot boolean := false;
begin
	select * into event from public.events where id = target_event;

	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		return false;
	end if;

	loop
		select count(*) into taken
		from public.signups
		where event_id = target_event and status in ('signed_up', 'offered');

		exit when event.signup_limit is not null and taken >= event.signup_limit;

		select * into next_signup
		from public.signups
		where event_id = target_event and status = 'waitlist'
		order by created_at, id
		limit 1;

		exit when next_signup.id is null;

		update public.signups
		set status = 'offered', offer_expires_at = now() + interval '24 hours'
		where id = next_signup.id;

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			next_signup.member_id,
			'waitlist',
			'Er is een plek voor je bij ' || event.name,
			'Je hebt 24 uur om hem te nemen. Daarna gaat hij naar de volgende op de wachtlijst.',
			private.event_page_url(target_event),
			target_event
		);

		has_offered_spot := true;
		next_signup := null;
	end loop;

	return has_offered_spot;
end;
$function$;

COMMENT ON FUNCTION private.fill_open_spots(bigint) IS 'Offers the free spots of an event to its waiting list: as long as it has room, the one who waits longest gets 24 hours to take a spot, with a notification; a spot that is offered counts as taken, and nothing is offered once the event is over. The caller holds the event''s row lock, so no sign-up slips in between. Answers only whether it offered a spot, never to whom: cancel_signup() hands the answer to whoever cancels, and who goes is for the event team, whose Aanmeldingen shows who got it. Security definer because nobody writes signups or notifications directly.';