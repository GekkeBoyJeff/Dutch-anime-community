-- list_mailbox_holders() also gives each member's Discord photo and rank, so "Berichten › Mailboxen" shows the faces of
-- a mailbox's holders, and a single holder's rank under their name. A web developer may not read the members table, so
-- the function stays the only way to them, still for the web developers alone. A function whose result changes is
-- dropped and made again, so its grants are given again too.

drop function public.list_mailbox_holders();

-- The members who may hold a mailbox, to choose from: their id, their name (the display name, else the Discord name),
-- their Discord photo and their rank. Only a web developer asks.
create function public.list_mailbox_holders()
returns table (id bigint, name text, avatar_url text, rank public.member_rank)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer gives a mailbox to someone' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.may_hold_mailbox(member.id)
	order by 2;
end;
$$;

revoke all on function public.list_mailbox_holders() from public, anon, authenticated, service_role;
grant execute on function public.list_mailbox_holders() to authenticated;
