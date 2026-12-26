-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.list_own_mailboxes() IS 'The mailboxes the signed-in member holds, while their rank lets them hold one, with the names of the other holders who may still hold it, for the choice of which mailbox a new mail goes out from. It gives only what that choice needs, about the caller''s own mailboxes; only the web developers read the table of holders itself.';

GRANT ALL ON FUNCTION public.list_own_mailboxes() TO authenticated;