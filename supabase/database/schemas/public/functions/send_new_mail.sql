-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.send_new_mail (
  target_mailbox_id bigint,
  to_address        text,
  subject           text,
  body              text,
  cc_addresses      text[] DEFAULT '{}'::text[],
  bcc_addresses     text[] DEFAULT '{}'::text[],
  closing           text   DEFAULT NULL::text,
  html              text   DEFAULT NULL::text,
  files             jsonb  DEFAULT '[]'::jsonb
)
  RETURNS bigint
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	clean_to text := lower(btrim(send_new_mail.to_address));
	clean_subject text := btrim(send_new_mail.subject);
	clean_body text := btrim(send_new_mail.body);
	clean_closing text := nullif(btrim(send_new_mail.closing), '');
	clean_html text := nullif(btrim(send_new_mail.html), '');
	clean_cc text[] := private.clean_mail_addresses(send_new_mail.cc_addresses);
	clean_bcc text[] := private.clean_mail_addresses(send_new_mail.bcc_addresses);
	mailbox public.mailboxes;
	new_conversation_id bigint;
	mail_id bigint;
begin
	select * into mailbox from public.mailboxes where id = send_new_mail.target_mailbox_id;

	if mailbox.id is null or not private.can_use_mailbox(mailbox.id) then
		raise exception 'Only who may use the mailbox writes a new mail from it' using errcode = '42501';
	end if;

	if clean_to is null or not private.is_mail_address(clean_to) then
		raise exception 'Not a mail address' using errcode = '22023';
	end if;

	if clean_subject is null or char_length(clean_subject) not between 1 and 1000 then
		raise exception 'A subject is 1 to 1000 characters' using errcode = '22023';
	end if;

	perform private.check_mail_text(clean_body, clean_closing, clean_html);

	insert into public.mail_conversations (mailbox_id, subject, contact_address)
	values (mailbox.id, clean_subject, clean_to)
	returning id into new_conversation_id;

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
		sent_by
	)
	values (
		'out',
		mailbox.id,
		new_conversation_id,
		mailbox.address,
		clean_to,
		clean_cc,
		clean_bcc,
		clean_subject,
		clean_body,
		clean_closing,
		clean_html,
		private.current_member_id()
	)
	returning id into mail_id;

	perform private.add_answer_files(mail_id, send_new_mail.files);

	return new_conversation_id;
end;
$function$;

COMMENT ON FUNCTION public.send_new_mail(bigint,text,text,text,text[],text[],text,text,jsonb) IS 'Writes a new mail from a mailbox, in a new conversation, only for whoever may use that mailbox (can_use_mailbox()). Security definer because nobody writes mail directly.';

GRANT ALL ON FUNCTION public.send_new_mail(bigint, text, text, text, text[], text[], text, text, jsonb) TO authenticated;