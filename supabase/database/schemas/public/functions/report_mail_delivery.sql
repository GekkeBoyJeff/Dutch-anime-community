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

GRANT ALL ON FUNCTION public.report_mail_delivery(bigint, text, text, public.mail_delivery_problem, text) TO service_role;