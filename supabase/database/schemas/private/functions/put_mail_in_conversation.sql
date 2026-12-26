-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.put_mail_in_conversation()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.conversation_id is not null then
		return new;
	end if;

	-- The same mail fetched twice: it gets the conversation of the stored one, and the insert then skips it (mail-sync
	-- inserts with "on conflict do nothing"), so no empty conversation is left behind.
	select stored.conversation_id into new.conversation_id
	from public.mail_messages as stored
	where stored.mailbox_id = new.mailbox_id and stored.message_id = new.message_id;

	if new.conversation_id is not null then
		return new;
	end if;

	select stored.conversation_id into new.conversation_id
	from public.mail_messages as stored
	where stored.mailbox_id = new.mailbox_id
		and (stored.message_id = new.in_reply_to or stored.message_id = any (new.reference_ids))
	order by stored.sent_or_received_at desc
	limit 1;

	if new.conversation_id is not null then
		return new;
	end if;

	insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name, last_message_at)
	values (new.mailbox_id, new.subject, new.from_address, new.from_name, new.sent_or_received_at)
	returning id into new.conversation_id;

	return new;
end;
$function$;