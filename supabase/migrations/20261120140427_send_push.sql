-- Web Push for new notifications. When a row is added to public.notifications, a trigger asks the Edge
-- Function send-push to push it to the member's installs. The function reads the notification, checks the
-- member's choice under Jij › Meldingen (notification_preferences) and removes installs the push service
-- reports as gone.
--
-- How the database reaches the function: pg_net sends an HTTP request in the background, after the insert
-- has committed, so a slow or failing push never holds up or undoes the insert. The request carries the
-- project's secret key (send-push answers only to that key). The address and the key are kept in Vault,
-- never in this file:
--
--   select vault.create_secret('https://<project-ref>.supabase.co', 'supabase_url');
--   select vault.create_secret('<the default secret key, sb_secret_...>', 'supabase_secret_key');
--
-- Without those two entries (the local database) the trigger sends nothing.


-- ---------------------------------------------------------------------------------------------------
-- 1. What send-push may read and delete
-- ---------------------------------------------------------------------------------------------------

-- The function works with the secret key, which runs as service_role. The first migration gave that role
-- nothing ("the secret key gets its grants together with the Edge Functions that use it"); this is exactly
-- what send-push needs.
grant select (id, member_id, kind, title, body, href) on public.notifications to service_role;
grant select (member_id, kind, push) on public.notification_preferences to service_role;
grant select (id, member_id, endpoint, p256dh_key, auth_secret) on public.push_subscriptions to service_role;
grant delete on public.push_subscriptions to service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. The trigger
-- ---------------------------------------------------------------------------------------------------

create extension if not exists pg_net with schema extensions;

-- Security definer: whoever adds a notification (another module's function, a trigger, the secret key)
-- needs no access to Vault or pg_net; this function reads the two Vault entries itself.
create function private.send_push_for_notification()
returns trigger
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
		return new;
	end if;

	perform net.http_post(
		url := project_url || '/functions/v1/send-push',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := jsonb_build_object('notification_id', new.id)
	);

	return new;
end;
$$;

revoke all on function private.send_push_for_notification() from public, anon, authenticated, service_role;

create trigger send_push_for_notification
after insert on public.notifications
for each row execute function private.send_push_for_notification();
