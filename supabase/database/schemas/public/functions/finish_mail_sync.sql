-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.finish_mail_sync (
  results jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	result record;
begin
	for result in
		select *
		from jsonb_to_recordset(finish_mail_sync.results) as item (address text, status text, message text)
	loop
		if result.status not in ('synced', 'login_failed', 'error', 'paused') then
			raise exception 'Unknown status %', result.status using errcode = '22023';
		end if;

		update public.mailboxes
		set
			syncing_until = null,
			last_synced_at = case when result.status = 'synced' then now() else last_synced_at end,
			paused_until = case result.status
				when 'synced' then null
				when 'login_failed' then now() + interval '30 minutes'
				else paused_until
			end,
			last_error = case result.status
				when 'synced' then null
				when 'paused' then last_error
				else left(coalesce(result.message, 'Unknown error'), 1000)
			end
		where address = result.address;
	end loop;
end;
$function$;

COMMENT ON FUNCTION public.finish_mail_sync(jsonb) IS 'Lets go of the mailboxes a run of mail-sync claimed and stores how it went, for mail-sync alone (service_role). Security definer because mail-sync may update only old_mail_swept_on of mailboxes, so this function and start_mail_sync, which sets the claim, are the only ways it writes the other columns.';

GRANT ALL ON FUNCTION public.finish_mail_sync(jsonb) TO service_role;