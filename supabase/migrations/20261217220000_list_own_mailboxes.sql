-- "Nieuwe mail" in "Berichten › Mail" sends only from a mailbox the member holds, and under each mailbox in its choice
-- "Versturen vanaf" says who else holds it ("Jij en Bram"). Only a web developer reads who holds a mailbox (migration
-- add_faces_to_mailbox_holders), so a holder could not see who shares their mailbox. This function gives a member only
-- what that choice needs, about the mailboxes they hold themselves; the table of holders stays as closed as it was.
--
--   list_own_mailboxes()   every mailbox the signed-in member holds, with the names of the others who hold it.


create function public.list_own_mailboxes()
returns table (id bigint, address text, other_holders text[])
language sql
stable
security definer
set search_path = ''
as $$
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
	left join public.members as other on other.id = other_holder.member_id
	group by mailbox.id, mailbox.address
	order by mailbox.address;
$$;

revoke all on function public.list_own_mailboxes() from public, anon, authenticated, service_role;
grant execute on function public.list_own_mailboxes() to authenticated;
