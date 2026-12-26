-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_new_staff()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.member_id is not null
		and exists (select 1 from public.events as event where event.id = new.event_id and event.status = 'published')
	then
		perform private.tell_staff(new.event_id, array[new.member_id]);
	end if;

	return new;
end;
$function$;