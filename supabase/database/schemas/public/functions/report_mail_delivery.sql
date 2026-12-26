-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.report_mail_delivery (
  target_mailbox_id   bigint,
  original_message_id text,
  reported_recipient  text,
  problem             public.mail_delivery_problem,
  note                text
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION public.report_mail_delivery(bigint,text,text,public.mail_delivery_problem,text) IS 'For mail-sync alone (service_role): marks the answer a delivery report is about and tells the holders who may still hold its mailbox, for a form''s conversation also who may use the forms, and for any other conversation the web developers when none of its holders may still hold it. Anyone can send a mail that looks like a report, so it must name an answer of that mailbox and an address the answer went to, and the notification names only that address and the answer''s subject, never words from the report.';

GRANT ALL ON FUNCTION public.report_mail_delivery(bigint, text, text, public.mail_delivery_problem, text) TO service_role;