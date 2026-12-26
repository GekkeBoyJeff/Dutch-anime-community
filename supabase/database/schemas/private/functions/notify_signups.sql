-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_signups (
  target_event bigint,
  title        text,
  body         text
)
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select signup.member_id, 'events', title, body, private.event_page_url(target_event), target_event
	from public.signups as signup
	where signup.event_id = target_event;
$function$;