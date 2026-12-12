-- Every night the clean-up of migration remove_old_personal_data runs: first private.remove_expired_data(), then a call
-- to the Edge Function remove-expired-files, which removes the receipt and banner files SQL cannot remove. It runs at
-- 01:30 UTC (02:30 Dutch time in winter, 03:30 in summer), so it is always done before the site is built again at
-- 04:00 (migration build_every_night) and the new build no longer shows what was removed. Both run in one command: when
-- the clean-up fails, no file goes either, and the next night tries both again.


-- ---------------------------------------------------------------------------------------------------
-- 1. The call to remove-expired-files
-- ---------------------------------------------------------------------------------------------------

-- Queues a request to remove-expired-files with the project's secret key from the Vault, as request_mail_sync does;
-- pg_net sends it once the transaction is committed. Without the Vault entries (the local database) it does nothing.
create function private.request_expired_files_removal()
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.request_expired_files_removal() from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. The job
-- ---------------------------------------------------------------------------------------------------

select cron.schedule(
	'remove-old-personal-data',
	'30 1 * * *',
	'select private.remove_expired_data(); select private.request_expired_files_removal();'
);
