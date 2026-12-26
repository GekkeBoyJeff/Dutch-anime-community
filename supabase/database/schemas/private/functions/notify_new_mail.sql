-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_new_mail()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;