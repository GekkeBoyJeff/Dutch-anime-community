-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.reply_to_message (
  form_message_id bigint DEFAULT NULL::bigint,
  conversation_id bigint DEFAULT NULL::bigint,
  body            text   DEFAULT NULL::text,
  closing         text   DEFAULT NULL::text,
  html            text   DEFAULT NULL::text,
  files           jsonb  DEFAULT '[]'::jsonb,
  to_address      text   DEFAULT NULL::text,
  cc_addresses    text[] DEFAULT '{}'::text[],
  bcc_addresses   text[] DEFAULT '{}'::text[]
)
  RETURNS bigint
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	clean_body text := btrim(reply_to_message.body);
	clean_closing text := nullif(btrim(reply_to_message.closing), '');
	clean_html text := nullif(btrim(reply_to_message.html), '');
	clean_to text := nullif(lower(btrim(reply_to_message.to_address)), '');
	clean_cc text[] := private.clean_mail_addresses(reply_to_message.cc_addresses);
	clean_bcc text[] := private.clean_mail_addresses(reply_to_message.bcc_addresses);
	form public.form_messages;
	conversation public.mail_conversations;
	answered public.mail_messages;
	answer_subject text;
	answer_references text[];
	answer_id bigint;
begin
	if (reply_to_message.form_message_id is null) = (reply_to_message.conversation_id is null) then
		raise exception 'Give a form or a conversation to answer' using errcode = '22023';
	end if;

	if clean_to is not null and not private.is_mail_address(clean_to) then
		raise exception 'Not a mail address' using errcode = '22023';
	end if;

	if reply_to_message.form_message_id is not null then
		if not private.can_use_forms() then
			raise exception 'Only the Oyabun answers forms' using errcode = '42501';
		end if;

		select * into form from public.form_messages where id = reply_to_message.form_message_id;

		if form.id is null then
			raise exception 'No such form' using errcode = 'P0002';
		end if;

		answer_subject := '[' || case form.topic
			when 'contact' then 'Contact'
			when 'cons' then 'Cons'
			when 'partners' then 'Partners'
			when 'pers' then 'Pers'
			when 'help_mee' then 'Help mee'
		end || '] Je bericht aan Dutch Anime Community';

		select conversation_row.* into conversation
		from public.mail_conversations as conversation_row
		where conversation_row.form_message_id = form.id;
	else
		select * into conversation from public.mail_conversations where id = reply_to_message.conversation_id;

		if conversation.id is null then
			raise exception 'No such conversation' using errcode = 'P0002';
		end if;

		-- The conversation of a form is answered as that form, by the Oyabun in "Formulieren", never as mail of contact@.
		if conversation.form_message_id is not null then
			raise exception 'The conversation of a form is answered as the form' using errcode = '42501';
		end if;

		if not private.can_use_mailbox(conversation.mailbox_id) then
			raise exception 'Only who may use the mailbox answers its mail' using errcode = '42501';
		end if;

		-- "Re: " once, also when the subject already has it, so a thread does not grow "Re: Re: Re:".
		answer_subject := case when conversation.subject ~* '^re:' then conversation.subject else 'Re: ' || conversation.subject end;
	end if;

	perform private.check_mail_text(clean_body, clean_closing, clean_html);

	if conversation.id is null then
		insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name, form_message_id)
		select mailbox.id, answer_subject, form.email, form.name, form.id
		from public.mailboxes as mailbox
		where mailbox.address = 'contact@dutchanimecommunity.nl'
		returning * into conversation;
	end if;

	select * into answered
	from public.mail_messages as mail
	where mail.conversation_id = conversation.id and mail.direction = 'in'
	order by mail.sent_or_received_at desc, mail.id desc
	limit 1;

	-- The References of an answer: the chain of the mail it answers (its References, or else its In-Reply-To), then
	-- that mail itself. Empty when nothing came in yet, such as the first answer to a form.
	answer_references := case
		when answered.id is null then '{}'
		when cardinality(answered.reference_ids) > 0 then answered.reference_ids
		else array_remove(array[answered.in_reply_to], null)
	end || array_remove(array[answered.message_id], null);

	insert into public.mail_messages (
		direction,
		mailbox_id,
		conversation_id,
		from_address,
		to_address,
		cc_addresses,
		bcc_addresses,
		subject,
		body,
		closing,
		html,
		in_reply_to,
		reference_ids,
		form_message_id,
		reply_to_mail_id,
		sent_by
	)
	values (
		'out',
		conversation.mailbox_id,
		conversation.id,
		(select address from public.mailboxes where id = conversation.mailbox_id),
		coalesce(clean_to, conversation.contact_address),
		clean_cc,
		clean_bcc,
		answer_subject,
		clean_body,
		clean_closing,
		clean_html,
		answered.message_id,
		answer_references,
		form.id,
		answered.id,
		private.current_member_id()
	)
	returning id into answer_id;

	perform private.add_answer_files(answer_id, reply_to_message.files);

	update public.mail_messages as mail
	set read_at = now()
	where mail.conversation_id = conversation.id and mail.direction = 'in' and mail.read_at is null;

	if form.id is not null then
		update public.form_messages set read_at = now() where id = form.id and read_at is null;
	end if;

	return answer_id;
end;
$function$;

COMMENT ON FUNCTION public.reply_to_message(bigint,bigint,text,text,text,jsonb,text,text[],text[]) IS 'Answers a form or a mail conversation in one go: the answer waits for mail-sync, from the conversation''s own mailbox and in its thread, both taken from the database and never from the browser. Only who may use the forms answers a form, and a conversation only who may use its mailbox, never the conversation of a form. Security definer because nobody writes mail directly.';

GRANT ALL ON FUNCTION public.reply_to_message(bigint, bigint, text, text, text, jsonb, text, text[], text[]) TO authenticated;