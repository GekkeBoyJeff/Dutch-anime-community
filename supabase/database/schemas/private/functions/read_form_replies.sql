-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.read_form_replies()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	update public.mail_messages as mail
	set read_at = new.read_at
	from public.mail_conversations as conversation
	where conversation.form_message_id = new.id
		and mail.conversation_id = conversation.id
		and mail.direction = 'in'
		and mail.read_at is null;

	return null;
end;
$function$;

COMMENT ON FUNCTION private.read_form_replies() IS 'Trigger that marks the replies to a form read when the form is read, so mail-sync marks them read on the server too. A trigger running as its owner, because who may use the forms changes a form, not the mail of the mailbox.';