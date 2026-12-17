-- Mail gets copies (Cc and Bcc) and a new mail written in the dashboard.
--
--   mail_messages.cc_addresses      of a mail that came in: the Cc line it had, shown as "aan … · cc …"; of an answer or
--                                   a new mail: the copies DAC sends with it.
--   mail_messages.bcc_addresses     the hidden copies of an answer or a new mail. A mail that came in has none: its Bcc
--                                   never reaches the one who got a hidden copy.
--   reply_to_message()              also takes the address the answer goes to (else, as before, the conversation's
--                                   contact), and its Cc and Bcc.
--   send_new_mail()                 "Nieuwe mail": a new conversation with one mail from a mailbox, for whoever may use
--                                   it, as for answering: its holders and the web developers. The screen offers the
--                                   mailboxes the member holds.
--   report_mail_delivery()          a delivery report about any address of an answer counts: Aan, Cc or Bcc.
--   private.build_mail_answer_json  gives mail-sync the copies to send.
--   private.check_mail_text()       the limits of a mail's text, closing and formatting, for an answer and a new mail.
--
-- A new mail and an answer with copies go out at once through the triggers of migration gather_mail_sync_work.
-- mail-sync reads and writes the copies, so it is deployed to a project only after this migration reached it: on test
-- after the merge into develop, on live after migrate-live. Deployed before, it can send no answer and store no mail.


-- ---------------------------------------------------------------------------------------------------
-- 1. Copies
-- ---------------------------------------------------------------------------------------------------

-- A mail that came in keeps at most 50 Cc addresses; mail-sync drops the rest.
alter table public.mail_messages
	add column cc_addresses text[] not null default '{}' check (cardinality(cc_addresses) <= 50),
	add column bcc_addresses text[] not null default '{}' check (cardinality(bcc_addresses) <= 20),
	add constraint mail_messages_bcc_only_out check (direction = 'out' or cardinality(bcc_addresses) = 0);

-- Whether a text is one mail address, as the contacts of a con check it, and at most 254 characters, as long as the
-- address of a form may be.
create function private.is_mail_address(address text)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select char_length(address) <= 254 and address ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$';
$$;

-- The addresses a member typed for Aan, Cc or Bcc, as they are stored: in lower case, without spaces around them, each
-- once in the order they were typed, at most 20. Refuses a text that is no mail address (22023), so a typo never goes
-- out as a copy.
create function private.clean_mail_addresses(addresses text[])
returns text[]
language plpgsql
immutable
set search_path = ''
as $$
declare
	cleaned text[];
begin
	select coalesce(array_agg(typed_once.address order by typed_once.first_position), '{}') into cleaned
	from (
		select lower(btrim(typed.address)) as address, min(typed.position) as first_position
		from unnest(coalesce(clean_mail_addresses.addresses, '{}')) with ordinality as typed (address, position)
		where btrim(typed.address) <> ''
		group by lower(btrim(typed.address))
	) as typed_once;

	if cardinality(cleaned) > 20 then
		raise exception 'At most 20 addresses' using errcode = '22023';
	end if;

	if exists (select 1 from unnest(cleaned) as address where not private.is_mail_address(address)) then
		raise exception 'Not a mail address' using errcode = '22023';
	end if;

	return cleaned;
end;
$$;

-- Refuses a mail whose text is empty or longer than 20000 characters, whose closing is longer than 2500, or whose
-- formatting (HTML) is longer than 200000 (22023). Takes them cleaned, as they are stored.
create function private.check_mail_text(body text, closing text, html text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
	if check_mail_text.body is null or char_length(check_mail_text.body) not between 1 and 20000 then
		raise exception 'A mail is 1 to 20000 characters' using errcode = '22023';
	end if;

	if char_length(check_mail_text.closing) > 2500 then
		raise exception 'A closing is at most 2500 characters' using errcode = '22023';
	end if;

	if char_length(check_mail_text.html) > 200000 then
		raise exception 'The HTML of a mail is at most 200000 characters' using errcode = '22023';
	end if;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Answering with copies
-- ---------------------------------------------------------------------------------------------------

drop function public.reply_to_message(bigint, bigint, text, text, text, jsonb);

-- As migration add_answer_files has it, with three more: the address it goes to (to_address; empty: the conversation's
-- contact, or the address of the form), and the copies.
create function public.reply_to_message(
	form_message_id bigint default null,
	conversation_id bigint default null,
	body text default null,
	closing text default null,
	html text default null,
	files jsonb default '[]',
	to_address text default null,
	cc_addresses text[] default '{}',
	bcc_addresses text[] default '{}'
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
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
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. A new mail
-- ---------------------------------------------------------------------------------------------------

-- "Nieuwe mail": a new conversation in the mailbox with one mail from it, with its copies, closing, formatting and files
-- as an answer has them, for whoever may use the mailbox (private.can_use_mailbox), as for answering. Returns the new
-- conversation.
create function public.send_new_mail(
	target_mailbox_id bigint,
	to_address text,
	subject text,
	body text,
	cc_addresses text[] default '{}',
	bcc_addresses text[] default '{}',
	closing text default null,
	html text default null,
	files jsonb default '[]'
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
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
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. A delivery report about a copy
-- ---------------------------------------------------------------------------------------------------

-- As migration report_mail_delivery has it, but a report counts when it names any address the answer went to, and the
-- notification names that address.
create or replace function public.report_mail_delivery(
	target_mailbox_id bigint,
	original_message_id text,
	reported_recipient text,
	problem public.mail_delivery_problem,
	note text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
	answer public.mail_messages;
	recipient text := lower(btrim(report_mail_delivery.reported_recipient));
	clean_note text := nullif(left(btrim(report_mail_delivery.note), 1000), '');
begin
	select * into answer
	from public.mail_messages as mail
	where mail.mailbox_id = report_mail_delivery.target_mailbox_id
		and mail.message_id = report_mail_delivery.original_message_id
		and mail.direction = 'out'
		and recipient = any (array[lower(mail.to_address)] || mail.cc_addresses || mail.bcc_addresses);

	if answer.id is null then
		return false;
	end if;

	if answer.delivery_problem = 'failed' or answer.delivery_problem = report_mail_delivery.problem then
		return true;
	end if;

	update public.mail_messages
	set
		delivery_problem = report_mail_delivery.problem,
		delivery_note = clean_note
	where id = answer.id;

	perform private.notify_mail_readers(
		answer.mailbox_id,
		answer.conversation_id,
		case report_mail_delivery.problem
			when 'failed' then 'Antwoord niet bezorgd aan '
			else 'Antwoord vertraagd aan '
		end || recipient,
		answer.subject
	);

	return true;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. What mail-sync sends
-- ---------------------------------------------------------------------------------------------------

-- As migration gather_mail_sync_work has it, with the copies.
create or replace function private.build_mail_answer_json(answer public.mail_messages)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
	select jsonb_build_object(
		'id', answer.id,
		'to_address', answer.to_address,
		'cc_addresses', to_jsonb(answer.cc_addresses),
		'bcc_addresses', to_jsonb(answer.bcc_addresses),
		'subject', answer.subject,
		'body', answer.body,
		'html', answer.html,
		'closing', answer.closing,
		'in_reply_to', answer.in_reply_to,
		'reference_ids', to_jsonb(answer.reference_ids),
		'message_id', answer.message_id,
		'sent_or_received_at', answer.sent_or_received_at,
		'files', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', file.id,
				'file_name', file.file_name,
				'content_type', file.content_type,
				'storage_path', file.storage_path
			) order by file.id)
			from public.mail_attachments as file
			where file.mail_message_id = answer.id
		), '[]')
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Who may call what
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.is_mail_address(text),
	private.clean_mail_addresses(text[]),
	private.check_mail_text(text, text, text),
	public.reply_to_message(bigint, bigint, text, text, text, jsonb, text, text[], text[]),
	public.send_new_mail(bigint, text, text, text, text[], text[], text, text, jsonb)
from public, anon, authenticated, service_role;

grant execute on function
	public.reply_to_message(bigint, bigint, text, text, text, jsonb, text, text[], text[]),
	public.send_new_mail(bigint, text, text, text, text[], text[], text, text, jsonb)
to authenticated;
