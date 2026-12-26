-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_event_published()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.created_by),
		'event_published',
		jsonb_build_object('event_id', new.id, 'name', new.name, 'slug', new.slug)
	);
	return new;
end;
$function$;