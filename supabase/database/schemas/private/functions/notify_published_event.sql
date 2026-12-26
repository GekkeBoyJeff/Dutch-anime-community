-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_published_event()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select member.id, 'events', 'Nieuw: ' || new.name, new.short_description, private.event_page_url(new.id), new.id
	from public.members as member
	where member.auth_user_id is not null
		and member.id is distinct from private.current_member_id()
		and not exists (
			select 1
			from public.notification_preferences as preference
			where preference.member_id = member.id and preference.kind = 'events' and not preference.push
		);
	return new;
end;
$function$;