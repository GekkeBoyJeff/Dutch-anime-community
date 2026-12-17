-- "Berichten › Afsluiting" asks the database for two more things:
--
-- 1. "Bekijk als" fills DAC's closing in the preview with another member's name for the Oyabun too, not only for the
--    web developers, so list_mailbox_holders() now answers the Oyabun as well. It still gives only the members who may
--    hold a mailbox (yakuza and higher), with their name, Discord photo and rank, and changes nothing; giving a
--    mailbox stays with the web developers (set_mailbox_holders()).
-- 2. Beside the line "2 mensen hebben bij Alleen jij een eigen afsluiting" the web developers see the faces of those
--    members: list_own_mail_closing_members() gives each member whose answers get their own closing, with their name
--    and Discord photo. It takes the place of count_own_mail_closings(), whose number is the length of that list.
--    Nobody reads another member's closing itself.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may hold a mailbox, also for the Oyabun
-- ---------------------------------------------------------------------------------------------------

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
	if not (private.is_web_developer() or private.can_use_forms()) then
		raise exception 'Only a web developer or the Oyabun lists who may hold a mailbox' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.may_hold_mailbox(member.id)
	order by 2;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Who uses their own closing
-- ---------------------------------------------------------------------------------------------------

drop function public.count_own_mail_closings();

-- The members whose answers get their own closing, for the web developers on "Berichten › Afsluiting": their id, their
-- name (the display name, else the Discord name) and their Discord photo. A member who switched back to DAC's closing
-- is not among them. Only who they are: nobody reads another member's closing.
create function public.list_own_mail_closing_members()
returns table (id bigint, name text, avatar_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer lists who uses their own closing' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.mail_closings as closing
	join public.members as member on member.id = closing.member_id
	where closing.is_used
	order by 2;
end;
$$;

revoke all on function public.list_own_mail_closing_members() from public, anon, authenticated, service_role;
grant execute on function public.list_own_mail_closing_members() to authenticated;
