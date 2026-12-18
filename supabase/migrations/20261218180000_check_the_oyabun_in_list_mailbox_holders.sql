-- list_mailbox_holders() gives "Bekijk als" on "Berichten › Afsluiting" the members whose name can fill in DAC's
-- closing: for the web developers and the Oyabun. It let through whoever may use "Formulieren" (can_use_forms()),
-- which is the Oyabun today, while its error, its comment and the page all name the Oyabun; if "Formulieren" ever opens
-- to more people, the page would not ask for them and the function would answer them. It now asks for the rank
-- itself, so the function, its error and the page hold one rule. Nothing else changes: it still gives only the members
-- who may hold a mailbox (yakuza and higher), and giving a mailbox stays with the web developers.

-- The members who may hold a mailbox: their id, their name (the display name, else the Discord name), their Discord
-- photo and their rank. A web developer asks to give a mailbox to someone, a web developer or the Oyabun to see DAC's
-- closing with someone's name.
create or replace function public.list_mailbox_holders()
returns table (id bigint, name text, avatar_url text, rank public.member_rank)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not (private.is_web_developer() or coalesce(private.current_rank() = 'oyabun', false)) then
		raise exception 'Only a web developer or the Oyabun lists who may hold a mailbox' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.may_hold_mailbox(member.id)
	order by 2;
end;
$$;
