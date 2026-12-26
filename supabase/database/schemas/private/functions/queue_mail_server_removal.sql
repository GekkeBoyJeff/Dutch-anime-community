-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.queue_mail_server_removal()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if old.imap_uid is not null and old.folder_id is not null then
		insert into public.mail_server_removals (mailbox_id, folder_id, uid, uid_validity)
		select old.mailbox_id, old.folder_id, old.imap_uid, folder.uid_validity
		from public.mail_folders as folder
		where folder.id = old.folder_id and folder.role <> 'trash';
	end if;

	return old;
end;
$function$;