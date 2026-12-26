-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.find_message_senders (
  addresses text[]
)
  RETURNS TABLE (
    address      text,
    member_id    bigint,
    name         text,
    handle       text,
    avatar_url   text,
    member_since timestamp with time zone,
    stand_visits integer
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	with asked as (
		select distinct asked_address.entry, lower(btrim(asked_address.entry)) as address
		from unnest(find_message_senders.addresses) as asked_address (entry)
	),
	readable as (
		select asked.entry, asked.address
		from asked
		where (
			(select private.can_use_forms())
			and exists (
				select 1 from public.form_messages as form where lower(btrim(form.email)) = asked.address
			)
		)
		or exists (
			select 1
			from public.mail_conversations as conversation
			where lower(btrim(conversation.contact_address)) = asked.address
				and private.can_use_mailbox(conversation.mailbox_id)
		)
	)
	select
		readable.entry,
		member.id,
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.discord_avatar_url,
		-- When they joined the server, or else when the dashboard first knew them, as Leden says.
		coalesce(member.joined_at, member.created_at),
		-- Every scan is one visit, to the stand of a con or to a meetup, as on their card and Het team.
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer
	from readable
	join auth.users as account
		on lower(btrim(account.email)) = readable.address
		and account.email_confirmed_at is not null
	join public.members as member on member.auth_user_id = account.id
	where member.in_server;
$function$;

COMMENT ON FUNCTION public.find_message_senders(text[]) IS 'The member behind each address that wrote to a form, for who may use the forms, or that is the other side of a conversation in a mailbox the caller may use, also one the mailbox began with a new mail; any other address gives no row, so the caller learns nothing about it. Only a confirmed sign-in address of a member in the server counts, and the sender of a mail can be forged, so it is a hint and not proof. Security definer because nobody may read auth.users and not every holder may read the members table or the scans; it checks the access to each address itself.';

GRANT ALL ON FUNCTION public.find_message_senders(text[]) TO authenticated;