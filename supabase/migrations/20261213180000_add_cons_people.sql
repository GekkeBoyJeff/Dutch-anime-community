-- The members of DAC whom the pages of Cons name: who keeps the contact with a convention ("Bij DAC"), who wrote down
-- what was agreed, and who may be chosen to keep the contact. Only Leden may read the members table, and an event
-- manager has Cons without Leden, so Cons gets names and photos through two functions, as Inhoud does through
-- content_people() and Geld through money_people():
--
--   cons_people(member_ids)   the name and photo of whichever members are asked for, to whoever may open Cons; the page
--                             asks for the members its rows point at
--   list_cons_editors()       the members who may change Cons, for the choice of who keeps the contact in "Aanpassen":
--                             only they work on a convention, so only they are offered


-- RPC: the name and photo of each member asked for, to anyone with Cons, for the members a page of Cons names. Ids it
-- does not know are left out, and a caller without Cons gets no one.
create function public.cons_people(member_ids bigint[])
returns table (member_id bigint, name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.members as member
	where member.id = any (member_ids)
		and (select private.access_level('cons')) <> 'none';
$$;

-- RPC: the members who may change Cons and can sign in, by name, for "Bij DAC" in "Aanpassen". Only for Cons with edit
-- access, who are the ones to change a convention. member_access_level() gives each member's access the way every
-- policy of Cons works it out, from their rank and their internal roles.
create function public.list_cons_editors()
returns table (member_id bigint, name text)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where (select private.access_level('cons')) = 'edit'
		and member.auth_user_id is not null
		and private.member_access_level(member.id, 'cons') = 'edit'
	order by 2;
$$;

revoke all on function public.cons_people(bigint[]), public.list_cons_editors()
from public, anon, authenticated, service_role;

grant execute on function public.cons_people(bigint[]), public.list_cons_editors() to authenticated;
