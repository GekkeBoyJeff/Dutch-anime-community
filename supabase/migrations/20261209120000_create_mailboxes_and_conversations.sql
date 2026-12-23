-- Mail in several mailboxes, shown as conversations. Until now "Berichten › Mail" was the one mailbox contact@ for the
-- Oyabun, a list of single mails. Now:
--   - mailboxes: every @dutchanimecommunity.nl mailbox mail-sync fetches. contact@ is added here; mail-sync adds the
--     others from its secrets (MAIL_ADDRESS_n), so no personal address is written in this public repository. A web
--     developer gives a mailbox to one member of rank yakuza or higher.
--   - mail_conversations: the mails of one exchange with one person in one mailbox, shown as one chat. A mail that
--     comes in joins the conversation of the mail it answers (its In-Reply-To or References header), else it starts
--     a new one. The archive moves from the single mail to the conversation.
--   - mail_messages gets its mailbox, its conversation and its References header, so an answer goes out from the
--     mailbox of its conversation and lands in the same thread in the other person's mail app.
--   - who reads and answers mail: whoever holds the mailbox, while their rank is yakuza or higher, and every web
--     developer (private.can_use_mailbox), no longer whoever has Berichten. The forms stay with Berichten (the
--     Oyabun), who still reads the answers to a form.
--   - a mail that comes in notifies whoever holds the mailbox, or every web developer when nobody may use it (kind
--     'mail'); the push follows their choice under "Jij › Meldingen".
--   - a form is read or unread and in the inbox or the archive, the same as a mail conversation, instead of handled:
--     handled_at becomes read_at (a form that was handled counts as read), and archived_at is new.
--   - the files that came with a mail are no longer copied into the Storage bucket mail: the Edge Function
--     mail-attachment fetches one from its mailbox when someone opens it. The rows of the files copied so far go, so
--     older mail shows no files, and so do the policies of the bucket. A migration cannot delete files from Storage:
--     after this is merged, the owner deletes the bucket mail in the Supabase dashboard of each project.
--
-- The mail already stored all belongs to contact@: every mail that came in becomes a conversation of its own with its
-- answers, and every answered form a conversation in contact@ with its answers, so a mail replying to it lands there.


-- ---------------------------------------------------------------------------------------------------
-- 1. The kind of notification
-- ---------------------------------------------------------------------------------------------------

-- A new mail in a mailbox you may use. The value is only used inside functions, which run after this migration has
-- committed, as a new enum value requires.
alter type public.notification_kind add value 'mail';


-- ---------------------------------------------------------------------------------------------------
-- 2. Mailboxes
-- ---------------------------------------------------------------------------------------------------

create table public.mailboxes (
	id bigint generated always as identity primary key,
	-- The address mail-sync signs in with: only DAC's own domain, in lower case.
	address text not null unique check (address ~ '^[a-z0-9._-]+@dutchanimecommunity\.nl$'),
	-- Who holds the mailbox: they read and answer its mail and hear about new mail. Null while nobody does. A web
	-- developer chooses, from the members of rank yakuza or higher.
	member_id bigint references public.members (id) on delete set null,
	-- The highest IMAP number mail-sync handled in this mailbox's inbox; it fetches what is above it. Null until the
	-- first run, which starts at the newest mail in the inbox then, so a new mailbox brings in no old mail.
	last_uid bigint,
	-- After a failed sign-in mail-sync skips the mailbox until this moment, so the mail server does not block it for
	-- failing again every minute; last_error is what the server said. Both are emptied by the next sign-in that works.
	paused_until timestamptz,
	last_error text check (char_length(last_error) <= 1000),
	-- When mail-sync last went through this mailbox without an error.
	last_synced_at timestamptz
);

create index mailboxes_member_id_idx on public.mailboxes (member_id);

alter table public.mailboxes enable row level security;

-- contact@ goes on from the highest IMAP number already stored, so no mail is fetched twice or skipped.
insert into public.mailboxes (address, last_uid)
select 'contact@dutchanimecommunity.nl', max(imap_uid)
from public.mail_messages;


-- ---------------------------------------------------------------------------------------------------
-- 3. Who may use a mailbox
-- ---------------------------------------------------------------------------------------------------

-- Whether a member's rank lets them hold a mailbox: yakuza and higher (a trial yakuza not yet). Security definer, so
-- the check reads the member's rank whoever asks.
create function private.may_hold_mailbox(target_member_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(
		(select rank in ('yakuza', 'head_yakuza', 'oyabun') from public.members where id = target_member_id),
		false
	);
$$;

-- Whether the signed-in member may read, answer and archive the mail of a mailbox: whoever holds it while their rank
-- still allows it (a holder who drops below yakuza loses it at once), and every web developer.
create function private.can_use_mailbox(target_mailbox_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select private.is_web_developer() or exists (
		select 1
		from public.mailboxes as mailbox
		where mailbox.id = target_mailbox_id
			and mailbox.member_id = private.current_member_id()
			and private.may_hold_mailbox(mailbox.member_id)
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Conversations
-- ---------------------------------------------------------------------------------------------------

create table public.mail_conversations (
	id bigint generated always as identity primary key,
	mailbox_id bigint not null references public.mailboxes (id),
	-- The subject of its first mail; an answer puts "Re: " in front of it.
	subject text not null default '' check (char_length(subject) <= 1000),
	-- Who the conversation is with: the sender of its first mail, or whoever sent the form. Answers go to this address.
	contact_address text not null check (char_length(contact_address) between 3 and 320),
	contact_name text check (char_length(contact_name) <= 200),
	-- When its newest mail came in or was written, to sort the list.
	last_message_at timestamptz not null default now(),
	-- When it was put in the archive; a new mail from the other person takes it back out.
	archived_at timestamptz
);

create index mail_conversations_mailbox_id_idx on public.mail_conversations (mailbox_id, last_message_at desc);

alter table public.mail_conversations enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 5. The mailbox and conversation of every mail
-- ---------------------------------------------------------------------------------------------------

alter table public.mail_messages
	add column mailbox_id bigint references public.mailboxes (id),
	add column conversation_id bigint references public.mail_conversations (id),
	-- The References header: the Message-IDs of the earlier mails of the thread, oldest first. A mail that came in
	-- keeps its own (mail-sync keeps the newest 50), to find its conversation; an answer gets the chain it sends.
	add column reference_ids text[] not null default '{}' check (cardinality(reference_ids) <= 100);

update public.mail_messages
set mailbox_id = (select id from public.mailboxes where address = 'contact@dutchanimecommunity.nl');

-- The conversations of the mail already stored, from the oldest: a mail that came in with the answers to it, an
-- answered form with its answers, and an answer left without either (to a form that was removed) on its own.
do $$
declare
	mail public.mail_messages;
	form public.form_messages;
	new_conversation_id bigint;
begin
	for mail in select * from public.mail_messages where direction = 'in' order by sent_or_received_at loop
		insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name)
		values (mail.mailbox_id, mail.subject, mail.from_address, mail.from_name)
		returning id into new_conversation_id;

		update public.mail_messages
		set conversation_id = new_conversation_id
		where id = mail.id or reply_to_mail_id = mail.id;
	end loop;

	for form in
		select * from public.form_messages
		where id in (select form_message_id from public.mail_messages)
		order by created_at
	loop
		insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name)
		select answer.mailbox_id, answer.subject, form.email, form.name
		from public.mail_messages as answer
		where answer.form_message_id = form.id
		order by answer.created_at
		limit 1
		returning id into new_conversation_id;

		update public.mail_messages set conversation_id = new_conversation_id where form_message_id = form.id;
	end loop;

	for mail in select * from public.mail_messages where conversation_id is null order by created_at loop
		insert into public.mail_conversations (mailbox_id, subject, contact_address)
		values (mail.mailbox_id, mail.subject, mail.to_address)
		returning id into new_conversation_id;

		update public.mail_messages set conversation_id = new_conversation_id where id = mail.id;
	end loop;
end;
$$;

-- A conversation is archived when its first mail was, and sorts by its newest mail.
update public.mail_conversations as conversation
set
	archived_at = (
		select mail.archived_at
		from public.mail_messages as mail
		where mail.conversation_id = conversation.id and mail.direction = 'in'
	),
	last_message_at = (
		select max(mail.sent_or_received_at) from public.mail_messages as mail where mail.conversation_id = conversation.id
	);

-- A Message-ID and an IMAP number are unique per mailbox, not over all of them: the same mail can be sent to two
-- mailboxes, and every mailbox numbers its own inbox from 1.
alter table public.mail_messages
	alter column mailbox_id set not null,
	alter column conversation_id set not null,
	drop constraint mail_messages_message_id_key,
	drop constraint mail_messages_imap_uid_key,
	add constraint mail_messages_mailbox_id_message_id_key unique (mailbox_id, message_id),
	add constraint mail_messages_mailbox_id_imap_uid_key unique (mailbox_id, imap_uid),
	drop column archived_at;

create index mail_messages_conversation_id_idx on public.mail_messages (conversation_id, sent_or_received_at);

-- A file of a mail is fetched from the mailbox when it is opened, by the mail's IMAP number (imap_uid) and the file's
-- MIME part, instead of being kept in the bucket mail. The rows of the files kept there so far go with it.
delete from public.mail_attachments;

alter table public.mail_attachments
	drop column storage_path,
	-- Where the file is in its mail, as IMAP numbers the parts: '2', or '1.2' inside another part.
	add column part text not null check (part ~ '^[0-9]+(\.[0-9]+)*$');


-- ---------------------------------------------------------------------------------------------------
-- 6. A mail that comes in
-- ---------------------------------------------------------------------------------------------------

-- Finds the conversation of a mail that comes in: the one of a stored mail of the same mailbox whose Message-ID it
-- names in In-Reply-To or References, else a new one with the sender. In the database, so every way a mail is stored
-- threads the same, and the conversation and the mail are written together.
create function private.put_mail_in_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

create trigger put_mail_in_conversation
before insert on public.mail_messages
for each row
when (new.direction = 'in')
execute function private.put_mail_in_conversation();

-- Moves a conversation up the list when a mail is stored in it. A mail from the other person also takes it out of
-- the archive; an answer of our own does not.
create function private.update_mail_conversation()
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
	end if;

	return null;
end;
$$;

create trigger update_mail_conversation
after insert on public.mail_messages
for each row execute function private.update_mail_conversation();

-- Tells about a mail that came in: whoever holds the mailbox and may use it, else every web developer, so someone
-- always hears about a new mail. The trigger send_push_for_notification then pushes it, if the member wants that.
create function private.notify_new_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	holder_id bigint;
	recipient_ids bigint[];
begin
	select member_id into holder_id from public.mailboxes where id = new.mailbox_id;

	if private.may_hold_mailbox(holder_id) then
		recipient_ids := array[holder_id];
	else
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
		'/dashboard/berichten/mail/?id=' || new.conversation_id
	from unnest(recipient_ids) as recipient_id;

	return null;
end;
$$;

create trigger notify_new_mail
after insert on public.mail_messages
for each row
when (new.direction = 'in')
execute function private.notify_new_mail();


-- ---------------------------------------------------------------------------------------------------
-- 7. Forms: read and archived, like mail
-- ---------------------------------------------------------------------------------------------------

-- When Berichten opened the form (null shows the dot), and when it was put in the archive (out of the inbox). The
-- column grant update (handled_at) and the policy of migration create_messages follow the column to its new name.
alter table public.form_messages rename column handled_at to read_at;
alter table public.form_messages add column archived_at timestamptz;

alter policy "Berichten marks forms handled" on public.form_messages rename to "Berichten marks forms read or archived";

grant update (archived_at) on public.form_messages to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 8. Answering
-- ---------------------------------------------------------------------------------------------------

-- Answers a form or a mail conversation in one go: the answer is stored as a mail that waits for SMTP (mail-sync sends
-- it within a minute) in the conversation it belongs to, and the form or the conversation's mail is read. A function,
-- so these steps happen together or not at all, and so the addresses, the subject and the thread come from the
-- database and never from the browser. Give either form_message_id or conversation_id. Returns the id of the answer.
--   - a form: only Berichten answers it, from contact@, in the form's conversation (made with the first answer).
--   - a conversation: only who may use its mailbox answers it, from that mailbox.
-- The answer goes to whoever the conversation is with, as an answer to the newest mail that came in from them:
-- In-Reply-To is that mail, References its chain followed by that mail, so it lands in the same thread. Its second
-- parameter was a mail before; a parameter cannot be renamed, so the function is made again.
drop function public.reply_to_message(bigint, bigint, text);

create function public.reply_to_message(
	form_message_id bigint default null,
	conversation_id bigint default null,
	body text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_body text := btrim(reply_to_message.body);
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
		if (select private.access_level('messages')) <> 'edit' then
			raise exception 'Only Berichten answers forms' using errcode = '42501';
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
		where conversation_row.id = (
			select answer.conversation_id from public.mail_messages as answer where answer.form_message_id = form.id limit 1
		);
	else
		select * into conversation from public.mail_conversations where id = reply_to_message.conversation_id;

		if conversation.id is null then
			raise exception 'No such conversation' using errcode = 'P0002';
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

	if conversation.id is null then
		insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name)
		select mailbox.id, answer_subject, form.email, form.name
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

revoke all on function public.reply_to_message(bigint, bigint, text) from public, anon, authenticated, service_role;
-- The function itself checks who may answer what.
grant execute on function public.reply_to_message(bigint, bigint, text) to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 9. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.mailboxes, public.mail_conversations from public, anon, authenticated, service_role;

revoke all on function
	private.may_hold_mailbox(bigint),
	private.can_use_mailbox(bigint),
	private.put_mail_in_conversation(),
	private.update_mail_conversation(),
	private.notify_new_mail()
from public, anon, authenticated, service_role;

-- The policies below call these as the signed-in member.
grant execute on function private.may_hold_mailbox(bigint), private.can_use_mailbox(bigint) to authenticated;

-- mailboxes: whoever may use one reads it (a web developer all of them). Only a web developer gives one to someone,
-- and only to a member of rank yakuza or higher; the address and the state of mail-sync are not for the browser.
create policy "Who may use a mailbox reads it"
on public.mailboxes for select
to authenticated
using (private.can_use_mailbox(id));

create policy "Web developers give a mailbox to a yakuza or higher"
on public.mailboxes for update
to authenticated
using ((select private.is_web_developer()))
with check ((select private.is_web_developer()) and (member_id is null or private.may_hold_mailbox(member_id)));

grant select on public.mailboxes to authenticated;
grant update (member_id) on public.mailboxes to authenticated;

-- The members a web developer can give a mailbox to, for the choice on "Berichten › Mailboxen": every member of rank
-- yakuza or higher who can sign in, with the name the dashboard shows and nothing else of their row. A function and
-- not a policy on members: a web developer may have no access to Leden or Beheer, and a policy would show them the
-- whole row (the card token, the Discord ID).
create function public.list_mailbox_holders()
returns table (id bigint, name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer gives a mailbox to someone' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where member.auth_user_id is not null and private.may_hold_mailbox(member.id)
	order by 2;
end;
$$;

revoke all on function public.list_mailbox_holders() from public, anon, authenticated, service_role;
grant execute on function public.list_mailbox_holders() to authenticated;

-- mail_conversations: whoever may use the mailbox reads them and puts them in the archive or back. They are made
-- only by the database (a mail that comes in, an answer to a form).
create policy "Who may use the mailbox reads its conversations"
on public.mail_conversations for select
to authenticated
using (private.can_use_mailbox(mailbox_id));

create policy "Who may use the mailbox archives its conversations"
on public.mail_conversations for update
to authenticated
using (private.can_use_mailbox(mailbox_id))
with check (private.can_use_mailbox(mailbox_id));

grant select on public.mail_conversations to authenticated;
grant update (archived_at) on public.mail_conversations to authenticated;

-- mail_messages: whoever may use the mailbox reads its mail and marks what came in read or unread (the column grant
-- update (read_at) of migration create_messages). Berichten still reads the answers to forms, which "Berichten ›
-- Formulieren" shows under each form. Mail is only written by mail-sync and reply_to_message(), never straight from
-- the browser, so nobody sends from a mailbox to an address of their choice.
drop policy "Berichten reads mail" on public.mail_messages;
drop policy "Berichten marks mail read or archived" on public.mail_messages;

create policy "Who may use the mailbox reads its mail"
on public.mail_messages for select
to authenticated
using (private.can_use_mailbox(mailbox_id));

create policy "Berichten reads the answers to forms"
on public.mail_messages for select
to authenticated
using (form_message_id is not null and (select private.access_level('messages')) <> 'none');

create policy "Who may use the mailbox marks its mail read"
on public.mail_messages for update
to authenticated
using (direction = 'in' and private.can_use_mailbox(mailbox_id))
with check (direction = 'in' and private.can_use_mailbox(mailbox_id));

-- mail_attachments: with the mail they came with.
drop policy "Berichten reads attachments" on public.mail_attachments;

create policy "Who may use the mailbox reads its attachments"
on public.mail_attachments for select
to authenticated
using (
	exists (
		select 1
		from public.mail_messages as mail
		where mail.id = mail_attachments.mail_message_id and private.can_use_mailbox(mail.mailbox_id)
	)
);

-- The bucket mail keeps no policy: no file is read from it any more (see the top of this file).
drop policy "Berichten reads mail attachments" on storage.objects;

-- mail-sync works with the secret key (service_role): it adds the mailboxes of its secret, and keeps per mailbox how
-- far it fetched and whether signing in failed. Who holds a mailbox stays out of its reach.
grant select, insert (address) on public.mailboxes to service_role;
grant update (last_uid, paused_until, last_error, last_synced_at) on public.mailboxes to service_role;
