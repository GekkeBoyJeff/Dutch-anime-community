-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.update_mail_conversation()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	update public.mail_conversations
	set last_message_at = greatest(last_message_at, new.sent_or_received_at)
	where id = new.conversation_id;

	if new.direction = 'in' then
		update public.mail_conversations set archived_at = null where id = new.conversation_id and archived_at is not null;

		update public.form_messages as form
		set
			archived_at = null,
			read_at = case when new.read_at is null then null else form.read_at end
		from public.mail_conversations as conversation
		where conversation.id = new.conversation_id and form.id = conversation.form_message_id;
	end if;

	return null;
end;
$function$;