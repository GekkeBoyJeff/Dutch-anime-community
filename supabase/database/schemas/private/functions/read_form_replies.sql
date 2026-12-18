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