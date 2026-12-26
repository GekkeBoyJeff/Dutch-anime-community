-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_internal_role_change()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if tg_op = 'INSERT' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (new.granted_by, 'internal_role_granted', new.member_id, jsonb_build_object('internal_role', new.internal_role));
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (private.current_member_id(), 'internal_role_revoked', old.member_id, jsonb_build_object('internal_role', old.internal_role));
	return old;
end;
$function$;

COMMENT ON FUNCTION private.log_internal_role_change() IS 'Trigger that writes a step in the audit log when an internal role is given or taken away. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';