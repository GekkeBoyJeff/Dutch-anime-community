-- Lets mail-sync keep "Berichten › Mail" and DAC's mailboxes on the mail server in step both ways, instead of only
-- copying new mail in. Reading, archiving and deleting in the dashboard then happen in the mailbox too, and the same
-- done in webmail shows in the dashboard; the team's answers land in the mailbox's Sent folder.
--
-- - mail_folders: per mailbox the folders mail-sync works in (inbox, archive, sent, trash), with what the server said
--   about each at the last run (UIDVALIDITY, the highest UID seen, HIGHESTMODSEQ), so a run that finds nothing changed
--   does nothing. UIDVALIDITY and HIGHESTMODSEQ are unsigned numbers larger than JavaScript reads safely, so they are
--   kept as text.
-- - mail_messages: where each mail is on the server (its folder and its UID in that folder, unique per folder instead
--   of per mailbox: UID 5 in the inbox and UID 5 in Sent are different mails), whether the server had it as seen at the
--   last run (the base: a side that differs from it changed), and for an answer sent before this change that it never
--   gets a copy in Sent.
-- - mail_server_removals: mail the dashboard deleted (a conversation deleted with "Verwijderen", or by the nightly
--   clean-up) that mail-sync still moves to the server's Trash. A trigger fills it; it holds no personal data.
-- - mailboxes: a lease (syncing_until), so two runs never work on one mailbox at once and an answer is never sent
--   twice, and the day mail older than two years was last moved to Trash.
-- - "Verwijderen": whoever may use a mailbox may delete its conversations.
-- - mail-sync's grants and two SQL functions: one empties the UIDs of a folder the server rebuilt, one removes the mail
--   that is no longer in a folder on the server.
--
-- The deployed mail-sync keeps working until the new one is deployed: mailboxes.last_uid stays until then.

-- The folders.
create type public.mail_folder_role as enum ('inbox', 'archive', 'sent', 'trash');

create table public.mail_folders (
	id bigint generated always as identity primary key,
	mailbox_id bigint not null references public.mailboxes (id) on delete cascade,
	role public.mail_folder_role not null,
	path text not null check (char_length(path) between 1 and 300),
	uid_validity text check (uid_validity ~ '^[0-9]{1,20}$'),
	last_uid bigint,
	highest_modseq text check (highest_modseq ~ '^[0-9]{1,20}$'),
	message_count integer,
	unique (mailbox_id, role),
	-- A mail points at (mailbox_id, id), so the database itself keeps a mail's folder in the mail's own mailbox.
	unique (mailbox_id, id)
);

alter table public.mail_folders enable row level security;

-- Where each mail is on the server, and what the server said about it at the last run.
alter table public.mail_messages
	add column folder_id bigint,
	add column is_seen_on_server boolean,
	add column has_no_sent_copy boolean not null default false,
	add constraint mail_messages_folder_fkey
		foreign key (mailbox_id, folder_id) references public.mail_folders (mailbox_id, id) on delete set null (folder_id),
	drop constraint mail_messages_mailbox_id_imap_uid_key,
	add constraint mail_messages_folder_id_imap_uid_key unique (folder_id, imap_uid);

alter table public.mailboxes
	add column syncing_until timestamptz,
	add column old_mail_swept_on date;

-- The mail the dashboard deleted that is still to go to the server's Trash, with the UIDVALIDITY its UID belongs to:
-- mail-sync moves it only while that still matches, so a UID can never point at a different mail.
create table public.mail_server_removals (
	id bigint generated always as identity primary key,
	mailbox_id bigint not null,
	folder_id bigint not null,
	uid bigint not null,
	uid_validity text,
	foreign key (mailbox_id, folder_id) references public.mail_folders (mailbox_id, id) on delete cascade
);

alter table public.mail_server_removals enable row level security;

-- A mail that is deleted while it has a place on the server goes on the list for its Trash; one already in Trash stays
-- there. A row whose UID was emptied first (gone from the server, or kept in Sent) is not listed.
create function private.queue_mail_server_removal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if old.imap_uid is not null and old.folder_id is not null then
		insert into public.mail_server_removals (mailbox_id, folder_id, uid, uid_validity)
		select old.mailbox_id, old.folder_id, old.imap_uid, folder.uid_validity
		from public.mail_folders as folder
		where folder.id = old.folder_id and folder.role <> 'trash';
	end if;

	return old;
end;
$$;

create trigger queue_mail_server_removal
after delete on public.mail_messages
for each row execute function private.queue_mail_server_removal();

-- The server rebuilt a folder (a new UIDVALIDITY): every UID stored for it now means nothing. The rows keep their
-- folder without a UID until mail-sync finds them again by their Message-ID; the folder starts over, and its waiting
-- removals go, because their UIDs could now point at a different mail.
create function public.reset_mail_folder(target_folder_id bigint, new_uid_validity text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
	update public.mail_messages set imap_uid = null where folder_id = target_folder_id and imap_uid is not null;

	update public.mail_folders
	set
		uid_validity = new_uid_validity,
		last_uid = null,
		highest_modseq = null
	where id = target_folder_id;

	delete from public.mail_server_removals where folder_id = target_folder_id;
end;
$$;

-- The mails of a folder that are no longer on the server (deleted or moved away in webmail), given every UID the folder
-- held when mail-sync listed it, and the highest UID that list could hold: a mail that arrived or moved in after it is
-- left alone. They go from the dashboard without being listed for the Trash. A conversation that lost its last mail
-- that came in goes too, its answers with it; those stay in the server's Sent. A conversation that only ever held
-- answers (to a form) keeps the others when one leaves Sent. Returns how many mails went.
create function public.remove_vanished_mail(target_folder_id bigint, kept_uids bigint[], listed_up_to bigint)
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

-- The mailboxes mail-sync knew before this change: their inbox, with how far the deployed mail-sync fetched, and the
-- mail that came in, in that inbox. Answers sent before now were never put in Sent, and never will be.
insert into public.mail_folders (mailbox_id, role, path, last_uid)
select id, 'inbox', 'INBOX', last_uid
from public.mailboxes;

update public.mail_messages as mail
set folder_id = folder.id
from public.mail_folders as folder
where folder.mailbox_id = mail.mailbox_id
	and folder.role = 'inbox'
	and mail.direction = 'in'
	and mail.imap_uid is not null;

update public.mail_messages set has_no_sent_copy = true where direction = 'out' and sent_at is not null;

-- Who may do what. Whoever may use a mailbox reads its folders (mail-attachment reads a mail's folder with the caller's
-- own client) and deletes its conversations, which takes their mails and files with them.
revoke all on table public.mail_folders, public.mail_server_removals from public, anon, authenticated, service_role;
revoke all on function private.queue_mail_server_removal() from public, anon, authenticated, service_role;
revoke all on function public.reset_mail_folder(bigint, text), public.remove_vanished_mail(bigint, bigint[], bigint)
from public, anon, authenticated, service_role;

create policy "Who may use the mailbox reads its folders"
on public.mail_folders for select
to authenticated
using (private.can_use_mailbox(mailbox_id));

grant select on public.mail_folders to authenticated;

create policy "Who may use the mailbox deletes its conversations"
on public.mail_conversations for delete
to authenticated
using (private.can_use_mailbox(mailbox_id));

grant delete on public.mail_conversations to authenticated;

-- mail-sync works with the secret key (service_role), which passes RLS: it keeps the folders and where each mail is,
-- marks mail read or unread and conversations archived as the server has them, works through the Trash list, and
-- claims a mailbox for its run.
grant select, insert, update on public.mail_folders to service_role;
grant select, insert, delete on public.mail_server_removals to service_role;
grant update (read_at, folder_id, imap_uid, is_seen_on_server) on public.mail_messages to service_role;
grant select, update (archived_at) on public.mail_conversations to service_role;
grant update (syncing_until, old_mail_swept_on) on public.mailboxes to service_role;
grant execute on function public.reset_mail_folder(bigint, text), public.remove_vanished_mail(bigint, bigint[], bigint)
to service_role;
