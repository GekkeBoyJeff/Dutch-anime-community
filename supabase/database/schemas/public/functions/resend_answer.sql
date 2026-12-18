CREATE FUNCTION public.resend_answer (
  answer_id bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	answer public.mail_messages;
begin
	select * into answer
	from public.mail_messages as mail
	where mail.id = resend_answer.answer_id and mail.direction = 'out';

	if answer.id is null then
		raise exception 'No such answer' using errcode = 'P0002';
	end if;

	if not (private.can_use_mailbox(answer.mailbox_id) or (answer.form_message_id is not null and private.can_use_forms())) then
		raise exception 'Only who may answer it sends an answer again' using errcode = '42501';
	end if;

	if answer.send_error is null or answer.sent_at is not null then
		raise exception 'Only an answer the mail server refused is sent again' using errcode = '22023';
	end if;

	update public.mail_messages set send_error = null where id = answer.id;
end;
$function$;

GRANT ALL ON FUNCTION public.resend_answer(bigint) TO authenticated;