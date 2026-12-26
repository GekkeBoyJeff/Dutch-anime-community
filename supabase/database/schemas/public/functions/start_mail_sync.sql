-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.start_mail_sync (
  addresses text[]
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	started jsonb;
begin
	insert into public.mailboxes (address)
	select unnest(start_mail_sync.addresses)
	on conflict (address) do nothing;

	with claimed as (
		update public.mailboxes
		set syncing_until = now() + interval '10 minutes'
		where address = any (start_mail_sync.addresses) and (syncing_until is null or syncing_until < now())
		returning id, address, paused_until, old_mail_swept_on
	)
	select coalesce(jsonb_agg(jsonb_build_object(
		'id', claimed.id,
		'address', claimed.address,
		'paused_until', claimed.paused_until,
		'old_mail_swept_on', claimed.old_mail_swept_on,
		'folders', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', folder.id,
				'role', folder.role,
				'path', folder.path,
				'uid_validity', folder.uid_validity,
				'last_uid', folder.last_uid,
				'highest_modseq', folder.highest_modseq,
				'message_count', folder.message_count
			) order by folder.id)
			from public.mail_folders as folder
			where folder.mailbox_id = claimed.id
		), '[]'),
		'work', public.find_mail_sync_work(claimed.id)
	)), '[]')
	into started
	from claimed;

	return started;
end;
$function$;

COMMENT ON FUNCTION public.start_mail_sync(text[]) IS 'For mail-sync alone (service_role): claims the mailboxes for one run, for at most ten minutes, and hands that run their work. A run that starts while the claim holds skips those mailboxes, so two runs do not work on one mailbox at the same time and do not both send the same answer.';

GRANT ALL ON FUNCTION public.start_mail_sync(text[]) TO service_role;