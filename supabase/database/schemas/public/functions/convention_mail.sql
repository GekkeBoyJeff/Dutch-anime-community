-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.convention_mail (
  target_convention bigint
)
  RETURNS TABLE (
    conversation_id bigint,
    mailbox_name    text,
    contact_name    text,
    contact_address text,
    subject         text,
    last_message_at timestamp with time zone,
    preview         text,
    can_open        boolean
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	with entries as (
		select stored.address as entry
		from public.convention_mail_addresses as stored
		where stored.convention_id = target_convention
		union
		select lower(contact.email)
		from public.convention_contacts as contact
		where contact.convention_id = target_convention and contact.email is not null
	),
	matching as (
		select conversation.id, conversation.mailbox_id, conversation.contact_name, conversation.contact_address,
			conversation.subject, conversation.last_message_at
		from public.mail_conversations as conversation
		where (select private.access_level('cons')) = 'edit'
			and exists (
				select 1
				from entries
				where lower(conversation.contact_address) = entries.entry
					or (
						starts_with(entries.entry, '@')
						and right(lower(conversation.contact_address), char_length(entries.entry)) = entries.entry
					)
			)
			and exists (
				select 1 from public.mail_messages as mail where mail.conversation_id = conversation.id and mail.direction = 'in'
			)
		order by conversation.last_message_at desc
		-- The tab shows no pages, so the newest 50 are enough.
		limit 50
	)
	select
		matching.id,
		split_part(mailbox.address, '@', 1),
		matching.contact_name,
		matching.contact_address,
		matching.subject,
		matching.last_message_at,
		-- The start of the newest mail, on one line, only for who may read the mailbox.
		case when access.can_open then (
			select left(btrim(regexp_replace(newest.body, '\s+', ' ', 'g')), 140)
			from public.mail_messages as newest
			where newest.conversation_id = matching.id
			order by newest.sent_or_received_at desc
			limit 1
		) end,
		access.can_open
	from matching
	join public.mailboxes as mailbox on mailbox.id = matching.mailbox_id
	cross join lateral (select private.can_use_mailbox(matching.mailbox_id) as can_open) as access
	order by matching.last_message_at desc;
$function$;

COMMENT ON FUNCTION public.convention_mail(bigint) IS 'The newest 50 mail conversations of a convention that hold a received mail, found by its addresses, its domains and the e-mail of its contacts, for Cons with edit access; anyone else gets nothing. Security definer so that the caller also sees the conversations of a mailbox they may not use: the start of the newest mail comes only with a conversation whose mailbox the caller may use, the others show only who it is with, its subject, its mailbox and when.';

GRANT ALL ON FUNCTION public.convention_mail(bigint) TO authenticated;