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

GRANT ALL ON FUNCTION public.reset_mail_folder(bigint, text) TO service_role;