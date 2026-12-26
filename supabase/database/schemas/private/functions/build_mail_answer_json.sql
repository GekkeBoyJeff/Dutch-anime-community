-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.build_mail_answer_json (
  answer public.mail_messages
)
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;