-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.reset_mail_folder (
  target_folder_id bigint,
  new_uid_validity text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	update public.mail_messages set imap_uid = null where folder_id = target_folder_id and imap_uid is not null;

	update public.mail_folders
	set
		uid_validity = new_uid_validity,
		last_uid = null,
		highest_modseq = null
	where id = target_folder_id;

	delete from public.mail_server_removals where folder_id = target_folder_id;
end;
$function$;

COMMENT ON FUNCTION public.reset_mail_folder(bigint,text) IS 'For mail-sync alone (service_role): a folder the mail server rebuilt starts over, and its waiting removals go, because their UIDs could now point at a different mail.';

GRANT ALL ON FUNCTION public.reset_mail_folder(bigint, text) TO service_role;