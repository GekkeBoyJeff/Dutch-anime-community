CREATE FUNCTION public.list_own_mailboxes()
  RETURNS TABLE (
    id            bigint,
    address       text,
    other_holders text[]
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select mailbox.id,
		mailbox.address,
		coalesce(
			array_agg(coalesce(other.display_name, other.discord_name) order by coalesce(other.display_name, other.discord_name))
				filter (where other.id is not null),
			'{}'
		)
	from public.mailboxes as mailbox
	join public.mailbox_holders as own_holder
		on own_holder.mailbox_id = mailbox.id
		and own_holder.member_id = (select private.current_member_id())
	left join public.mailbox_holders as other_holder
		on other_holder.mailbox_id = mailbox.id
		and other_holder.member_id <> own_holder.member_id
		and private.may_hold_mailbox(other_holder.member_id)
	left join public.members as other on other.id = other_holder.member_id
	where private.may_hold_mailbox(own_holder.member_id)
	group by mailbox.id, mailbox.address
	order by mailbox.address;
$function$;

GRANT ALL ON FUNCTION public.list_own_mailboxes() TO authenticated;