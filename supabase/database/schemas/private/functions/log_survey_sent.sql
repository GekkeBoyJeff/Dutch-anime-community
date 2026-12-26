-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_survey_sent()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.status <> 'open' or old.status <> 'draft' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.sent_by),
		'survey_sent',
		jsonb_build_object('survey_id', new.id, 'title', new.title)
	);
	return new;
end;
$function$;

COMMENT ON FUNCTION private.log_survey_sent() IS 'Trigger that writes a step in the audit log when a survey is sent. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';