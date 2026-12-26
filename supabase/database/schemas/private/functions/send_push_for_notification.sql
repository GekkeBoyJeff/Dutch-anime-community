-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.send_push_for_notification()
  RETURNS TRIGGER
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
		return new;
	end if;

	perform net.http_post(
		url := project_url || '/functions/v1/send-push',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := jsonb_build_object('notification_id', new.id)
	);

	return new;
end;
$function$;

COMMENT ON FUNCTION private.send_push_for_notification() IS 'Trigger that asks the Edge Function send-push to push a new notification, through pg_net after the commit. Security definer: whoever adds a notification needs no access to Vault or pg_net, because this function reads the two Vault entries itself; without them (a local database) it sends nothing.';