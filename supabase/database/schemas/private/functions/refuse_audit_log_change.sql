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