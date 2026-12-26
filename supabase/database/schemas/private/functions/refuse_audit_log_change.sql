-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.refuse_audit_log_change()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	if tg_op = 'DELETE' then
		if old.created_at < now() - interval '2 years' then
			return old;
		end if;
	end if;

	raise exception 'audit_log is append-only: rows cannot be changed or removed'
		using errcode = 'insufficient_privilege';
end;
$function$;

COMMENT ON FUNCTION private.refuse_audit_log_change() IS 'Trigger that keeps the audit log append-only, also for the database owner: every update and truncate is refused, and a delete only passes for a step older than two years, which the nightly clean-up removes. No role has a delete grant on audit_log, so only the owner can delete at all and the age is the only check needed.';