CREATE FUNCTION private.request_mail_sync_for_answer()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform private.request_mail_sync();

	return null;
end;
$function$;