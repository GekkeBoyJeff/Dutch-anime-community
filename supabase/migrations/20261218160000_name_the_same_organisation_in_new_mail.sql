-- The bell names the same organisation for a new mail as the list of "Berichten › Mail" does.
--
-- An address can belong to contacts of several organisations of the cons. The notification of a new mail named the
-- organisation of the oldest of those contacts, while the list names the first organisation by name, the order in which
-- list_mail_organisations() gives them. notify_new_mail() now takes the first by name too; with one organisation nothing
-- changes.


-- As in migration notify_new_forms_and_name_the_mailbox, with the organisation chosen by name.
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
	order by lower(btrim(contact.organisation)), contact.id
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
