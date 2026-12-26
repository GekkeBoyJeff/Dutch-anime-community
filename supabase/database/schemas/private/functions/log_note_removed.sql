-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.log_note_removed() IS 'Trigger that writes a step in the audit log when a note is archived, or when it is deleted before it was archived; deleting a note that is already archived writes no second step. Security definer because nobody may insert into audit_log directly. The nightly clean-up (nobody signed in) removes an old note without a step, because a new step would keep its trace two more years.';