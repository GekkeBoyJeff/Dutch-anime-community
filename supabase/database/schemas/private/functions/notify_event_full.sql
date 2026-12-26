-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_event_full()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
			and notification.event_id = event.id
			and notification.title = full_title
	) then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href, event_id)
	values (
		event.created_by,
		'events',
		full_title,
		case
			when event.has_waitlist then 'Alle ' || event.signup_limit || ' plekken zijn bezet. Wie zich nu aanmeldt, komt op de wachtlijst.'
			else 'Alle ' || event.signup_limit || ' plekken zijn bezet. Aanmelden is gesloten.'
		end,
		private.event_page_url(event.id),
		event.id
	);

	return new;
end;
$function$;