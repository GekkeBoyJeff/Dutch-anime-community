CREATE FUNCTION private.log_note_removed()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if tg_op = 'UPDATE' then
		if old.archived_at is null and new.archived_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (new.archived_by, 'note_removed', new.member_id, '{}');
		end if;
		return new;
	end if;

	if private.current_member_id() is null then
		return old;
	end if;

	if old.archived_at is null then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (private.current_member_id(), 'note_removed', old.member_id, '{}');
	end if;
	return old;
end;
$function$;