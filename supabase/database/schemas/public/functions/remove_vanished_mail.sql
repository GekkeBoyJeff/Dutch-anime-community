-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.remove_vanished_mail (
  target_folder_id bigint,
  kept_uids        bigint[],
  listed_up_to     bigint
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	gone_ids bigint[];
	gone_conversation_ids bigint[];
	empty_conversation_ids bigint[];
begin
	select array_agg(id), array_agg(distinct conversation_id) filter (where direction = 'in')
	into gone_ids, gone_conversation_ids
	from public.mail_messages
	where folder_id = target_folder_id
		and imap_uid is not null
		and imap_uid <= listed_up_to
		and imap_uid <> all (kept_uids);

	if gone_ids is null then
		return 0;
	end if;

	-- Without its UID the removal trigger leaves the mail off the Trash list: it is not on the server any more.
	update public.mail_messages set imap_uid = null where id = any (gone_ids);
	delete from public.mail_messages where id = any (gone_ids);

	select array_agg(conversation.id)
	into empty_conversation_ids
	from public.mail_conversations as conversation
	where conversation.id = any (gone_conversation_ids)
		and conversation.form_message_id is null
		and not exists (
			select 1
			from public.mail_messages as mail
			where mail.conversation_id = conversation.id and mail.direction = 'in'
		);

	if empty_conversation_ids is not null then
		update public.mail_messages set imap_uid = null where conversation_id = any (empty_conversation_ids);
		delete from public.mail_conversations where id = any (empty_conversation_ids);
	end if;

	return cardinality(gone_ids);
end;
$function$;

COMMENT ON FUNCTION public.remove_vanished_mail(bigint,bigint[],bigint) IS 'For mail-sync alone (service_role): removes from the dashboard the mail that is gone from a folder on the server. Security definer because mail-sync has no delete grant on mail_messages or mail_conversations; it removes the mail of that folder the server no longer lists, and a conversation, with the answers left in it but not their copies on the server, only when no mail that came in is left in it and it is not a form''s.';

GRANT ALL ON FUNCTION public.remove_vanished_mail(bigint, bigint[], bigint) TO service_role;