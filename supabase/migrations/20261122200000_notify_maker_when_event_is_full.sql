-- "Je krijgt een melding als het vol is" (DS6-21 1.4): when the last spot of a published event with a limit is taken,
-- whoever made the event gets one notification, "Spelletjesmiddag is vol". A trigger on signups, so every way a spot
-- is taken counts: sign_up(), take_offered_spot() and the waiting list moving up.
--
-- Only a confirmed spot (status 'signed_up') counts. A spot offered to the waiting list for 24 hours ('offered') is
-- held, not taken: the person may still say no. Once per event: someone cancelling and the spot being taken again
-- does not notify a second time.

create function private.notify_event_full()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	taken integer;
	full_title text;
begin
	if new.status <> 'signed_up' then
		return new;
	end if;

	select * into event from public.events where id = new.event_id;

	if event.status <> 'published' or event.signup_limit is null or event.created_by is null then
		return new;
	end if;

	select count(*) into taken from public.signups where event_id = event.id and status = 'signed_up';

	if taken < event.signup_limit then
		return new;
	end if;

	full_title := event.name || ' is vol';

	if exists (
		select 1
		from public.notifications as notification
		where notification.member_id = event.created_by
			and notification.kind = 'events'
			and notification.href = private.event_page_url(event.id)
			and notification.title = full_title
	) then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		event.created_by,
		'events',
		full_title,
		case
			when event.has_waitlist then 'Alle ' || event.signup_limit || ' plekken zijn bezet. Wie zich nu aanmeldt, komt op de wachtlijst.'
			else 'Alle ' || event.signup_limit || ' plekken zijn bezet. Aanmelden is gesloten.'
		end,
		private.event_page_url(event.id)
	);

	return new;
end;
$$;

revoke all on function private.notify_event_full() from public, anon, authenticated;

create trigger notify_event_full
after insert or update of status on public.signups
for each row execute function private.notify_event_full();
