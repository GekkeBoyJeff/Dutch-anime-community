-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.cancel_signups_of_deleted_account()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	freed_event bigint;
begin
	for freed_event in
		select signup.event_id
		from public.signups as signup
		join public.events as event on event.id = signup.event_id
		where signup.member_id = new.id
			and (event.is_weekly or coalesce(event.ends_at, event.starts_at) >= now())
		order by signup.event_id
	loop
		perform 1 from public.events where id = freed_event for update;
		delete from public.signups where event_id = freed_event and member_id = new.id;
		perform private.fill_open_spots(freed_event);
	end loop;
	return new;
end;
$function$;