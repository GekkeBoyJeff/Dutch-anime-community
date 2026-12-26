-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_changed_event()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.status = 'published' and old.status = 'published' and (
		new.starts_at is distinct from old.starts_at
		or new.ends_at is distinct from old.ends_at
		or new.place is distinct from old.place
	) then
		perform private.notify_signups(new.id, new.name || ' is veranderd', 'De datum, de tijd of de plek is anders. Kijk op de pagina.');
	end if;
	return new;
end;
$function$;