-- The bell tells about new mail and new forms the way "Berichten" names them.
--
-- 1. A mail that came in names the mailbox it came in on, "Nieuwe mail op info@", and under it who sent it, then the
--    subject: "Jaarbeurs Utrecht · Standhuur F12". Who sent it is the organisation of the con contact with that address,
--    as the list of "Berichten › Mail" shows it, else the name in the mail, else its address. Until now it read "Nieuwe
--    mail van {name}" with only the subject under it. Who hears about it stays as it was (notify_mail_readers).
-- 2. A form that comes in from the site tells whoever may use "Formulieren" (private.may_use_forms): "Nieuw formulier:
--    {subject}", with the name of whoever sent it and the name of the form under it ("Anouk de Wit · Help mee"), leading
--    to the form. Until now a new form told nobody; only the count beside "Formulieren" showed it. It is a notification
--    of its own kind, 'forms', so the bell gives it its own icon and its push has its own switch under "Jij › Meldingen".


-- ---------------------------------------------------------------------------------------------------
-- 1. A new mail
-- ---------------------------------------------------------------------------------------------------

create or replace function private.notify_new_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	mailbox_address text;
	sender text;
begin
	select address into mailbox_address from public.mailboxes where id = new.mailbox_id;

	select btrim(contact.organisation) into sender
	from public.convention_contacts as contact
	where lower(contact.email) = lower(new.from_address) and contact.organisation is not null
	order by contact.id
	limit 1;

	perform private.notify_mail_readers(
		new.mailbox_id,
		new.conversation_id,
		'Nieuwe mail op ' || split_part(mailbox_address, '@', 1) || '@',
		concat_ws(' · ', coalesce(sender, nullif(btrim(new.from_name), ''), new.from_address), nullif(btrim(new.subject), ''))
	);

	return null;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. A new form
-- ---------------------------------------------------------------------------------------------------

alter type public.notification_kind add value 'forms';

-- Tells whoever may use "Formulieren" about a form that came in from the site. The trigger send_push_for_notification
-- then pushes it, if the member wants pushes of kind 'forms'.
create function private.notify_new_form()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.notifications (member_id, kind, title, body, href)
	select
		member.id,
		'forms',
		'Nieuw formulier: ' || new.subject,
		concat_ws(' · ', new.name, new.form_name),
		'/dashboard/berichten/?id=' || new.id
	from public.members as member
	where private.may_use_forms(member.id);

	return null;
end;
$$;

create trigger notify_new_form
after insert on public.form_messages
for each row execute function private.notify_new_form();

revoke all on function private.notify_new_form() from public, anon, authenticated, service_role;
