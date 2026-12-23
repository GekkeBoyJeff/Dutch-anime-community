-- A form keeps its whole conversation in "Berichten › Formulieren": the answers of DAC, and what the visitor writes back
-- by mail, with its files. The first answer to a form makes a conversation in contact@ (reply_to_message), and a reply
-- by mail already joins it, because its In-Reply-To or References names the Message-ID mail-sync gave the answer
-- (private.put_mail_in_conversation). But only whoever may use contact@ could read that reply, so the Oyabun, who
-- answers the forms, never saw it, and "Berichten › Mail" showed the conversation once a reply came in. Now:
--
--   - mail_conversations.form_message_id: the form a conversation belongs to. reply_to_message() sets it when it makes
--     the conversation and finds the conversation by it; the conversations made so far get it from their answers. It
--     goes with its form ("Verwijderen" on a form, or the clean-up two years after the form came in), its mails with it,
--     so a form leaves Berichten with its answers and replies, as "Verwijderen" says; until now the answers stayed
--     behind without their form. mail-sync then moves those mails to the server's Trash.
--   - the Oyabun (private.can_use_forms) reads the conversations of forms, all their mail and its files, and nothing
--     else of contact@. The answers were already theirs to read; the policy that gave them goes into the new one. A
--     file is read by whoever may read its mail, one policy instead of one per reader. Where a mail is on the server
--     stays mail-sync's: the Edge Function mail-attachment looks that up with the secret key once the caller's own
--     client found the file.
--   - the conversation of a form is the form's: a holder of contact@ no longer archives, deletes or answers it as mail
--     (reply_to_message() refuses it); the Oyabun answers it as the form.
--   - a reply that comes in takes its form out of the archive and, when it is not read yet, makes the form unread, so it
--     shows in the inbox of "Formulieren" and in its count. Reading the form reads its replies too, so mail-sync marks
--     them read in contact@ on the server.
--   - a reply to a form tells everyone who may read it, each once: who may use "Formulieren" (private.may_use_forms, for
--     any member, which can_use_forms() now asks for the signed-in one) and the holders of contact@, with a link to the
--     form in "Formulieren". Until now it told only the holders, with a link to "Mail", which no longer shows the
--     conversation of a form. It is a notification of kind 'mail', so its push follows each member's switch "Mail"
--     under "Jij › Meldingen", as new mail does.
--   - a conversation of a form stays when its last reply leaves the server (deleted in webmail): the form and its
--     answers are still there. remove_vanished_mail() removed it until now, its answers with it.


-- ---------------------------------------------------------------------------------------------------
-- 1. The form of a conversation
-- ---------------------------------------------------------------------------------------------------

-- Unique: a form has one conversation. The unique index also finds a form's conversation, and its conversation when the
-- form goes.
alter table public.mail_conversations
	add column form_message_id bigint unique references public.form_messages (id) on delete cascade;

-- An answer goes with its form too, instead of staying without it. Every answer to a form is in the form's
-- conversation, which goes with the form anyway, so this removes nothing more. It keeps the database from first emptying
-- an answer's form_message_id while the same delete removes its conversation: that update is checked against the
-- conversation, already gone, and refused.
alter table public.mail_messages
	drop constraint mail_messages_form_message_id_fkey,
	add constraint mail_messages_form_message_id_fkey
		foreign key (form_message_id) references public.form_messages (id) on delete cascade;

-- Every conversation made by an answer to a form, from the first answer of each form.
update public.mail_conversations as conversation
set form_message_id = answer.form_message_id
from (
	select distinct on (form_message_id) form_message_id, conversation_id
	from public.mail_messages
	where form_message_id is not null
	order by form_message_id, created_at
) as answer
where conversation.id = answer.conversation_id;


-- ---------------------------------------------------------------------------------------------------
-- 2. Answering a form
-- ---------------------------------------------------------------------------------------------------

-- Answers a form or a mail conversation in one go, as migration add_mail_closings has it, with the same signature, so
-- its grants stay. Only the Oyabun answers a form (can_use_forms), in the conversation of that form, which the first
-- answer makes in contact@ and which is found by its form; a conversation, only who may use its mailbox, and never the
-- conversation of a form.
create or replace function public.reply_to_message(
	form_message_id bigint default null,
	conversation_id bigint default null,
	body text default null,
	closing text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_body text := btrim(reply_to_message.body);
	clean_closing text := nullif(btrim(reply_to_message.closing), '');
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

	if clean_body is null or char_length(clean_body) not between 1 and 20000 then
		raise exception 'An answer is 1 to 20000 characters' using errcode = '22023';
	end if;

	if char_length(clean_closing) > 2500 then
		raise exception 'A closing is at most 2500 characters' using errcode = '22023';
	end if;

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
		subject,
		body,
		closing,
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
		conversation.contact_address,
		answer_subject,
		clean_body,
		clean_closing,
		answered.message_id,
		answer_references,
		form.id,
		answered.id,
		private.current_member_id()
	)
	returning id into answer_id;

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
-- 3. A reply by mail to a form
-- ---------------------------------------------------------------------------------------------------

-- Moves a conversation up the list when a mail is stored in it. A mail from the other person also takes it out of
-- the archive; an answer of our own does not. In the conversation of a form it does the same to the form, which
-- "Formulieren" shows by its own read_at and archived_at: back in the inbox, and unread unless the reply came in read
-- (opened in webmail before mail-sync fetched it).
create or replace function private.update_mail_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- Reads the replies of a form when the form is read (opened in "Formulieren", or answered), so mail-sync marks them
-- read in the mailbox too. A trigger, because the Oyabun may change a form, not the mail of contact@.
create function private.read_form_replies()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

create trigger read_form_replies
after update of read_at on public.form_messages
for each row
when (old.read_at is null and new.read_at is not null)
execute function private.read_form_replies();

-- Whether a member may read, answer, mark and remove the site's forms: the Oyabun alone. For any member, so a
-- notification can find them; can_use_forms() asks it for the signed-in member, so the rule is written once.
-- Security definer, so it reads the member's rank whoever asks.
create function private.may_use_forms(target_member_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce((select rank = 'oyabun' from public.members where id = target_member_id), false);
$$;

create or replace function private.can_use_forms()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select private.may_use_forms(private.current_member_id());
$$;

-- Tells about a mail that came in: every holder of the mailbox who may hold it, else every web developer, so someone
-- always hears about a new mail. A reply to a form tells everyone who may read it, each once: who may use "Formulieren"
-- and the holders of the mailbox, with a link to the form. The trigger send_push_for_notification then pushes it, if
-- the member wants pushes of kind 'mail'.
create or replace function private.notify_new_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	form_id bigint;
	recipient_ids bigint[];
begin
	select form_message_id into form_id from public.mail_conversations where id = new.conversation_id;

	select array_agg(holder.member_id) into recipient_ids
	from public.mailbox_holders as holder
	where holder.mailbox_id = new.mailbox_id and private.may_hold_mailbox(holder.member_id);

	if form_id is not null then
		select array_agg(member.id) into recipient_ids
		from public.members as member
		where member.id = any (coalesce(recipient_ids, '{}')) or private.may_use_forms(member.id);
	elsif recipient_ids is null then
		select array_agg(held.member_id) into recipient_ids
		from public.member_internal_roles as held
		where held.internal_role = 'web_developer';
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		recipient_id,
		'mail',
		'Nieuwe mail van ' || coalesce(new.from_name, new.from_address),
		nullif(new.subject, ''),
		case
			when form_id is null then '/dashboard/berichten/mail/?id=' || new.conversation_id
			else '/dashboard/berichten/?id=' || form_id
		end
	from unnest(recipient_ids) as recipient_id;

	return null;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. A reply that leaves the server
-- ---------------------------------------------------------------------------------------------------

-- The mails of a folder that are no longer on the server (deleted or moved away in webmail), given every UID the folder
-- held when mail-sync listed it, and the highest UID that list could hold: a mail that arrived or moved in after it is
-- left alone. They go from the dashboard without being listed for the Trash. A conversation that lost its last mail
-- that came in goes too, its answers with it; those stay in the server's Sent. The conversation of a form stays: the
-- form and its answers are still there, and so does a conversation that only ever held answers when one leaves Sent.
-- Returns how many mails went.
create or replace function public.remove_vanished_mail(target_folder_id bigint, kept_uids bigint[], listed_up_to bigint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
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
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function private.read_form_replies(), private.may_use_forms(bigint) from public, anon, authenticated, service_role;

-- "Berichten › Formulieren" shows each form with its conversation: the answers, and the replies by mail with their
-- files. The Oyabun reads those rows and no other mail of contact@. The policy on mail_messages looks at the
-- conversation, never at mail_messages itself, which would make the policy call itself.
create policy "The Oyabun reads the conversations of forms"
on public.mail_conversations for select
to authenticated
using (form_message_id is not null and (select private.can_use_forms()));

drop policy "The Oyabun reads the answers to forms" on public.mail_messages;

create policy "The Oyabun reads the mail of a form's conversation"
on public.mail_messages for select
to authenticated
using (
	(select private.can_use_forms())
	and exists (
		select 1
		from public.mail_conversations as conversation
		where conversation.id = mail_messages.conversation_id and conversation.form_message_id is not null
	)
);

-- A file is read with its mail, whoever may read that mail: the policies on mail_messages decide, in one place.
drop policy "Who may use the mailbox reads its attachments" on public.mail_attachments;

create policy "Who reads a mail reads its files"
on public.mail_attachments for select
to authenticated
using (exists (select 1 from public.mail_messages as mail where mail.id = mail_attachments.mail_message_id));

-- The conversation of a form belongs to its form: whoever holds contact@ still reads it as mail of the mailbox, but
-- only the form archives it or takes it away ("Verwijderen" on the form). A holder could otherwise archive or delete a
-- form's conversation, which "Mail" no longer shows.
alter policy "Who may use the mailbox archives its conversations"
on public.mail_conversations
using (form_message_id is null and private.can_use_mailbox(mailbox_id))
with check (form_message_id is null and private.can_use_mailbox(mailbox_id));

alter policy "Who may use the mailbox deletes its conversations"
on public.mail_conversations
using (form_message_id is null and private.can_use_mailbox(mailbox_id));
