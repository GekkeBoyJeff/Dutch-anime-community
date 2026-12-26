-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.find_mail_sync_work (
  target_mailbox_id bigint
)
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION public.find_mail_sync_work(bigint) IS 'Everything that waits in one mailbox for mail-sync, for mail-sync alone (service_role): it hands out the answers of any mailbox, whoever holds it.';

GRANT ALL ON FUNCTION public.find_mail_sync_work(bigint) TO service_role;