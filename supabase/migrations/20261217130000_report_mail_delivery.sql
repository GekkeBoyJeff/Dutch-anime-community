-- An answer shows whether it arrived. "Verstuurd" means DAC's mail server took the answer; whether it reached the other
-- person only shows when a server further on reports back, with a delivery report (RFC 3464) to the answer's sender,
-- which is the mailbox itself: "delayed" while that server keeps trying (the relay refused it for now), "failed" when it
-- gives up (the address does not exist, the mailbox is full). Until now mail-sync stored such a report as a mail, a
-- conversation of its own with "Mail Delivery System", and the answer kept "Verstuurd".
--
--   mail_messages.delivery_problem   'delayed' or 'failed' for an answer a delivery report was about; null for one no
--                                    report came back about. A failure is final: a later delay report changes nothing.
--   mail_messages.delivery_note      why, as the server said it.
--   report_mail_delivery()           mail-sync marks the answer a report is about, found by the Message-ID the report
--                                    returns and the recipient it names, and whoever reads the mailbox hears about it.
--                                    Answers whether the report was about one of the mailbox's answers: only then
--                                    mail-sync leaves it out of the dashboard (it stays in the mailbox on the server).
--                                    Anyone can send a mail that looks like a report, so the report must name the
--                                    address the answer went to, and what it says stays under the answer: the
--                                    notification names the answer's subject, never words from the report.
--   private.notify_mail_readers()    who hears about a mail and where the notification leads, in one place: the new
--                                    mail (notify_new_mail) and the delivery report use it.


-- ---------------------------------------------------------------------------------------------------
-- 1. The delivery of an answer
-- ---------------------------------------------------------------------------------------------------

create type public.mail_delivery_problem as enum ('delayed', 'failed');

alter table public.mail_messages
	add column delivery_problem public.mail_delivery_problem,
	add column delivery_note text check (char_length(delivery_note) <= 1000);


-- ---------------------------------------------------------------------------------------------------
-- 2. Who hears about a mail
-- ---------------------------------------------------------------------------------------------------

-- Tells about a mail in a conversation: whoever holds its mailbox and may still hold it; for a conversation that began
-- with a form, also whoever may use the forms (Berichten), and the notification leads to that form; with neither, every
-- web developer, so someone always hears about it. The trigger send_push_for_notification then pushes it, if the member
-- wants that.
create function private.notify_mail_readers(target_mailbox_id bigint, target_conversation_id bigint, title text, body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	form_id bigint;
	recipient_ids bigint[];
begin
	select form_message_id into form_id from public.mail_conversations where id = target_conversation_id;

	select array_agg(holder.member_id) into recipient_ids
	from public.mailbox_holders as holder
	where holder.mailbox_id = target_mailbox_id and private.may_hold_mailbox(holder.member_id);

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
		notify_mail_readers.title,
		notify_mail_readers.body,
		case
			when form_id is null then '/dashboard/berichten/mail/?id=' || target_conversation_id
			else '/dashboard/berichten/?id=' || form_id
		end
	from unnest(recipient_ids) as recipient_id;
end;
$$;

-- Tells whoever reads the mailbox about a mail that came in (notify_mail_readers).
create or replace function private.notify_new_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	perform private.notify_mail_readers(
		new.mailbox_id,
		new.conversation_id,
		'Nieuwe mail van ' || coalesce(new.from_name, new.from_address),
		nullif(new.subject, '')
	);

	return null;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. A delivery report
-- ---------------------------------------------------------------------------------------------------

-- Marks the answer of a mailbox that a delivery report is about, and tells whoever reads the mailbox. A report that adds
-- nothing (the same one read twice, a delay after a failure) changes nothing and tells nobody. Returns whether the
-- report was about an answer of this mailbox.
create function public.report_mail_delivery(
	target_mailbox_id bigint,
	original_message_id text,
	reported_recipient text,
	problem public.mail_delivery_problem,
	note text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
	answer public.mail_messages;
	clean_note text := nullif(left(btrim(report_mail_delivery.note), 1000), '');
begin
	select * into answer
	from public.mail_messages as mail
	where mail.mailbox_id = report_mail_delivery.target_mailbox_id
		and mail.message_id = report_mail_delivery.original_message_id
		and mail.direction = 'out'
		and lower(mail.to_address) = lower(btrim(report_mail_delivery.reported_recipient));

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
		end || answer.to_address,
		answer.subject
	);

	return true;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Who may call what
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.notify_mail_readers(bigint, bigint, text, text),
	public.report_mail_delivery(bigint, text, text, public.mail_delivery_problem, text)
from public, anon, authenticated, service_role;

-- mail-sync works with the secret key (service_role). Whoever may read an answer reads its two new columns with it:
-- the grant on mail_messages is on the whole table.
grant execute on function public.report_mail_delivery(bigint, text, text, public.mail_delivery_problem, text) to service_role;
