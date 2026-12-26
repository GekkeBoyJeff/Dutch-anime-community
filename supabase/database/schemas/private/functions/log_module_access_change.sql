-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_module_access_change()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.access = old.access then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		private.current_member_id(),
		'module_access_changed',
		jsonb_build_object(
			'rank', new.rank,
			'internal_role', new.internal_role,
			'module', new.module,
			'from', old.access,
			'to', new.access
		)
	);
	return new;
end;
$function$;

COMMENT ON FUNCTION private.log_module_access_change() IS 'Trigger that writes a step in the audit log for every changed cell of the access table, whoever changes it. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';