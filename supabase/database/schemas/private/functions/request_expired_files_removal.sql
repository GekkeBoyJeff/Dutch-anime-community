CREATE FUNCTION private.request_expired_files_removal()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	project_url text;
	secret_key text;
begin
	select decrypted_secret into project_url from vault.decrypted_secrets where name = 'supabase_url';
	select decrypted_secret into secret_key from vault.decrypted_secrets where name = 'supabase_secret_key';

	if project_url is null or secret_key is null then
		return;
	end if;

	perform net.http_post(
		url := project_url || '/functions/v1/remove-expired-files',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := '{}'::jsonb
	);
end;
$function$;