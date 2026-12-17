-- mail-sync asks the database for its work in one call at the start of a run and reports how the run went in one call
-- at the end, instead of asking for each step on its own. Every request mail-sync makes to the database goes through
-- the project's API gateway, which logs each one in full; with a question per step, per folder and per mailbox (about
-- forty a minute, nearly all answered with "nothing"), those logs went over the plan's log quota. A minute in which
-- nothing changed now costs two requests.
--
--   find_mail_sync_work(mailbox)   what waits in one mailbox: the answers to send, the sent answers to put in Sent, the
--                                  answers in Sent whose files are still in the bucket, the mails whose read state or
--                                  conversation the dashboard changed, and the mails on the Trash list. The rule for
--                                  each lives here, once. mail-sync asks again during a run only when the run changed
--                                  something these lists depend on (it sent answers, or brought in what the server
--                                  changed).
--   start_mail_sync(addresses)     adds a row for every mailbox in mail-sync's secrets, claims each one no other run
--                                  holds (the lease, so two runs never work on one mailbox and an answer is never sent
--                                  twice), and gives each one it claimed with its row, its folders and its work.
--   finish_mail_sync(results)      lets go of the claimed mailboxes and stores per mailbox how the run went: when it last
--                                  went well, a pause of 30 minutes after a refused sign-in, and the last error. Until
--                                  now an error other than a refused sign-in was only in the run's answer, which nobody
--                                  reads.
--   A new answer, or one sent again with "Opnieuw versturen", asks mail-sync to run at once (pg_net sends the request
--   once the transaction is committed), so it goes out within seconds instead of at the next minute. A run that finds
--   the mailbox held by another leaves it to the next minute, as before.
--
-- mail-sync no longer writes those columns of mailboxes itself, so it loses the grants to do so. The mail-sync deployed
-- before this one fails at the start of every run until the new one is deployed; no mail is lost, it waits on the
-- server and in the dashboard until then.


-- ---------------------------------------------------------------------------------------------------
-- 1. The work that waits in a mailbox
-- ---------------------------------------------------------------------------------------------------

-- How many answers, and how many mails moved to Archive and back, one run handles per mailbox and per list; the rest
-- follows in the next run. Mails whose read state changed and the Trash list have no limit: each is a UID and a flag.
create function private.mail_sync_batch_size()
returns integer
language sql
immutable
as $$
	select 25;
$$;

-- An answer as mail-sync sends it and puts it in Sent: its headers, its text and HTML, its closing, and its files
-- oldest first (each in the bucket until the answer is in Sent).
create function private.build_mail_answer_json(answer public.mail_messages)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
	select jsonb_build_object(
		'id', answer.id,
		'to_address', answer.to_address,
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

-- Everything that waits in one mailbox for mail-sync, as one object of lists:
--   answers_to_send       written in "Berichten", not sent and not refused, oldest first
--   answers_to_file       sent, but not in the mailbox's Sent folder yet (an answer from before mail-sync kept them
--                         there never goes: has_no_sent_copy), in the order they went out
--   answers_with_files    in Sent, with a file still in the bucket, which becomes the part of the copy in Sent
--   to_read, to_unread    mails in the inbox or Archive whose read state in the dashboard differs from what the server
--                         had at the last run; a mail whose state on the server is not known yet is left alone
--   to_archive, to_inbox  mails that came in, in the inbox while their conversation is archived, or in Archive while
--                         it is not
--   removals              the Trash list (mail_server_removals)
create function public.find_mail_sync_work(target_mailbox_id bigint)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
	with
		folder as (
			select id, role from public.mail_folders where mailbox_id = target_mailbox_id
		),
		-- The mails with a place on the server, each with that place as mail-sync marks or moves it: its row, its
		-- folder and its UID there.
		placed_mail as (
			select
				mail.*,
				folder.role as folder_role,
				jsonb_build_object(
					'id', mail.id,
					'folder_id', mail.folder_id,
					'imap_uid', mail.imap_uid
				) as place
			from public.mail_messages as mail
			join folder on folder.id = mail.folder_id
			where mail.mailbox_id = target_mailbox_id and mail.imap_uid is not null
		)
	select jsonb_build_object(
		'answers_to_send', coalesce((
			select jsonb_agg(private.build_mail_answer_json(answer) order by answer.created_at)
			from (
				select *
				from public.mail_messages
				where mailbox_id = target_mailbox_id and direction = 'out' and sent_at is null and send_error is null
				order by created_at
				limit private.mail_sync_batch_size()
			) as answer
		), '[]'),
		'answers_to_file', coalesce((
			select jsonb_agg(private.build_mail_answer_json(answer) order by answer.sent_at)
			from (
				select *
				from public.mail_messages
				where mailbox_id = target_mailbox_id
					and direction = 'out'
					and sent_at is not null
					and folder_id is null
					and not has_no_sent_copy
				order by sent_at
				limit private.mail_sync_batch_size()
			) as answer
		), '[]'),
		'answers_with_files', coalesce((
			select jsonb_agg(private.build_mail_answer_json(answer) order by answer.id)
			from (
				select *
				from public.mail_messages as mail
				where mail.mailbox_id = target_mailbox_id
					and mail.direction = 'out'
					and mail.folder_id is not null
					and exists (
						select 1
						from public.mail_attachments as file
						where file.mail_message_id = mail.id and file.storage_path is not null
					)
				order by mail.id
				limit private.mail_sync_batch_size()
			) as answer
		), '[]'),
		'to_read', coalesce((
			select jsonb_agg(mail.place)
			from placed_mail as mail
			where mail.folder_role in ('inbox', 'archive') and mail.read_at is not null and mail.is_seen_on_server = false
		), '[]'),
		'to_unread', coalesce((
			select jsonb_agg(mail.place)
			from placed_mail as mail
			where mail.folder_role in ('inbox', 'archive') and mail.read_at is null and mail.is_seen_on_server = true
		), '[]'),
		'to_archive', coalesce((
			select jsonb_agg(mail.place)
			from (
				select mail.*
				from placed_mail as mail
				join public.mail_conversations as conversation on conversation.id = mail.conversation_id
				where mail.folder_role = 'inbox' and mail.direction = 'in' and conversation.archived_at is not null
				order by mail.id
				limit private.mail_sync_batch_size()
			) as mail
		), '[]'),
		'to_inbox', coalesce((
			select jsonb_agg(mail.place)
			from (
				select mail.*
				from placed_mail as mail
				join public.mail_conversations as conversation on conversation.id = mail.conversation_id
				where mail.folder_role = 'archive' and mail.direction = 'in' and conversation.archived_at is null
				order by mail.id
				limit private.mail_sync_batch_size()
			) as mail
		), '[]'),
		'removals', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', removal.id,
				'folder_id', removal.folder_id,
				'uid', removal.uid,
				'uid_validity', removal.uid_validity
			) order by removal.id)
			from public.mail_server_removals as removal
			where removal.mailbox_id = target_mailbox_id
		), '[]')
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The start and the end of a run
-- ---------------------------------------------------------------------------------------------------

-- Adds a row for every address in mail-sync's secrets that has none yet, then claims every one of them no other run
-- holds, for 10 minutes: longer than an Edge Function may run at all (400 seconds), so a run that stopped halfway frees
-- it by itself and a live one never loses it. Gives each mailbox this run now holds: its row, its folders and its work;
-- an address left out is held by another run. A mailbox paused after a refused sign-in is claimed too: mail-sync
-- decides on the pause (isPaused, which mail-attachment shares) and lets go of it at the end.
create function public.start_mail_sync(addresses text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
	started jsonb;
begin
	insert into public.mailboxes (address)
	select unnest(start_mail_sync.addresses)
	on conflict (address) do nothing;

	with claimed as (
		update public.mailboxes
		set syncing_until = now() + interval '10 minutes'
		where address = any (start_mail_sync.addresses) and (syncing_until is null or syncing_until < now())
		returning id, address, paused_until, old_mail_swept_on
	)
	select coalesce(jsonb_agg(jsonb_build_object(
		'id', claimed.id,
		'address', claimed.address,
		'paused_until', claimed.paused_until,
		'old_mail_swept_on', claimed.old_mail_swept_on,
		'folders', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', folder.id,
				'role', folder.role,
				'path', folder.path,
				'uid_validity', folder.uid_validity,
				'last_uid', folder.last_uid,
				'highest_modseq', folder.highest_modseq,
				'message_count', folder.message_count
			) order by folder.id)
			from public.mail_folders as folder
			where folder.mailbox_id = claimed.id
		), '[]'),
		'work', public.find_mail_sync_work(claimed.id)
	)), '[]')
	into started
	from claimed;

	return started;
end;
$$;

-- Lets go of the mailboxes a run claimed and stores how it went for each, from a list of { address, status, message }:
--   synced        the run went well: the pause and the last error go, and last_synced_at is now
--   login_failed  the mail server refused the sign-in: the mailbox is skipped for 30 minutes, so a wrong password fails
--                 twice an hour instead of sixty times and the mail server does not block the address
--   error         something else went wrong: the error is kept, the mailbox is tried again next minute
--   paused        skipped, because it is paused: only the lease goes
create function public.finish_mail_sync(results jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	result record;
begin
	for result in
		select *
		from jsonb_to_recordset(finish_mail_sync.results) as item (address text, status text, message text)
	loop
		if result.status not in ('synced', 'login_failed', 'error', 'paused') then
			raise exception 'Unknown status %', result.status using errcode = '22023';
		end if;

		update public.mailboxes
		set
			syncing_until = null,
			last_synced_at = case when result.status = 'synced' then now() else last_synced_at end,
			paused_until = case result.status
				when 'synced' then null
				when 'login_failed' then now() + interval '30 minutes'
				else paused_until
			end,
			last_error = case result.status
				when 'synced' then null
				when 'paused' then last_error
				else left(coalesce(result.message, 'Unknown error'), 1000)
			end
		where address = result.address;
	end loop;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. An answer goes out at once
-- ---------------------------------------------------------------------------------------------------

-- Asks mail-sync to run now, for an answer that waits to go out: a new one, or one sent again after the mail server
-- refused it. Without the Vault entries (the local database) request_mail_sync does nothing.
create function private.request_mail_sync_for_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	perform private.request_mail_sync();

	return null;
end;
$$;

create trigger request_mail_sync_for_new_answer
after insert on public.mail_messages
for each row
when (new.direction = 'out' and new.sent_at is null and new.send_error is null)
execute function private.request_mail_sync_for_answer();

create trigger request_mail_sync_for_resent_answer
after update of send_error on public.mail_messages
for each row
when (new.direction = 'out' and new.sent_at is null and old.send_error is not null and new.send_error is null)
execute function private.request_mail_sync_for_answer();


-- ---------------------------------------------------------------------------------------------------
-- 4. Who may call what
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.mail_sync_batch_size(),
	private.build_mail_answer_json(public.mail_messages),
	private.request_mail_sync_for_answer(),
	public.find_mail_sync_work(bigint),
	public.start_mail_sync(text[]),
	public.finish_mail_sync(jsonb)
from public, anon, authenticated, service_role;

-- mail-sync works with the secret key (service_role).
grant execute on function
	public.find_mail_sync_work(bigint),
	public.start_mail_sync(text[]),
	public.finish_mail_sync(jsonb)
to service_role;

-- What start_mail_sync and finish_mail_sync now write for it, and mailboxes.last_uid, which moved to the folders.
revoke insert (address) on public.mailboxes from service_role;
revoke update (last_uid, paused_until, last_error, last_synced_at, syncing_until) on public.mailboxes from service_role;
