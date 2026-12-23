-- "Opnieuw versturen": an answer the mail server refused can be sent again. mail-sync gives such an answer its error in
-- send_error and leaves it from then on (it sends only answers without one), and nobody could clear that error: the
-- browser may not change an answer (no policy and no column grant on outgoing mail), so a refused answer stayed
-- "Niet verstuurd" for good.
--
--   - resend_answer(): whoever may answer it clears the error of one refused answer, and mail-sync sends it within a
--     minute, as it sends every waiting answer. A function and not a policy, because who may do it is a check RLS cannot
--     express on the row alone: an answer to a form is the Oyabun's, who need not hold the mailbox it goes out from
--     (contact@), and any other answer belongs to whoever may use its mailbox.
--   - The answer keeps its Message-ID, its date and its place in the conversation: the same mail goes out again, so a
--     reply to it lands in the same thread, and its bubble stays where it is.

-- Sends a refused answer again, for "Opnieuw versturen" under its bubble in "Berichten": only an outgoing answer, only
-- for whoever may use its mailbox or, for an answer to a form, the Oyabun, and only while the mail server refused it and
-- it did not go out.
create function public.resend_answer(answer_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.resend_answer(bigint) from public, anon, authenticated, service_role;
-- The function itself checks who sends an answer again.
grant execute on function public.resend_answer(bigint) to authenticated;
