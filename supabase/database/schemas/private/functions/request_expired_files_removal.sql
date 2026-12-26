-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.request_expired_files_removal() IS 'Asks the Edge Function remove-expired-files to remove the files SQL cannot remove, after the nightly clean-up. It reads the address and the secret key from Vault itself, so the key is in no file; without those entries (a local database) it does nothing.';