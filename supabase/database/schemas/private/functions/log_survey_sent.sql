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