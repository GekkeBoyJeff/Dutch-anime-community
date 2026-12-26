-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_changed_address()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	event_name text;
begin
	select name into event_name from public.events where id = new.event_id and status = 'published';

	if event_name is not null and new.address is distinct from old.address then
		perform private.notify_signups(new.event_id, event_name || ' is veranderd', 'Het adres is anders. Kijk op de pagina.');
	end if;
	return new;
end;
$function$;