CREATE FUNCTION private.deploy_after_page_delete()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform private.request_deploy();

	return null;
end;
$function$;