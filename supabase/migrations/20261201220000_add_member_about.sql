-- Someone in the team writes a few words about themselves under "Jij › Gegevens", and the back of their card on Het
-- team shows them (the back of their own card keeps the QR code for the stand). They are their own words and stand on
-- the public site, so only they change them, and deleting their account wipes them like their other profile fields.


-- ---------------------------------------------------------------------------------------------------
-- 1. The words
-- ---------------------------------------------------------------------------------------------------

-- At most 200 characters: what fits on the back of a card. Empty is null, so a card without words is easy to tell.
alter table public.members
	add column about text check (char_length(about) between 1 and 200);

-- A member reads and changes it as their other profile fields: the policies on members already limit both to their own
-- row, and let Leden read everyone's.
grant select (about) on public.members to authenticated;
grant update (about) on public.members to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The team for the site, now with the words
-- ---------------------------------------------------------------------------------------------------

-- As in one_rule_for_member_photos, with about added. A function's columns cannot change in place, so it is made anew,
-- and its grants with it.
drop function public.team_members();

create function public.team_members()
returns table (
	name text,
	handle text,
	photo_url text,
	rank public.member_rank,
	site_roles public.internal_role[],
	favourite_anime text,
	visits integer,
	about text
)
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url,
		member.rank,
		roles.site_roles,
		member.favourite_anime,
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer,
		member.about
	from public.members as member
	cross join lateral (
		select coalesce(array_agg(held.internal_role order by held.internal_role), '{}') as site_roles
		from public.member_internal_roles as held
		where held.member_id = member.id and held.internal_role in ('editor', 'web_developer')
	) as roles
	where member.auth_user_id is not null
		and member.in_server
		and (member.rank <> 'member' or cardinality(roles.site_roles) > 0)
	order by member.rank desc, coalesce(member.display_name, member.discord_name);
$$;

revoke all on function public.team_members() from public, anon, authenticated, service_role;
grant execute on function public.team_members() to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 3. Deleting an account wipes the words too
-- ---------------------------------------------------------------------------------------------------

-- As in delete_my_account, with about = null added to the profile fields it wipes.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_user_id uuid := (select auth.uid());
	own_member_id bigint;
begin
	select id into own_member_id from public.members where auth_user_id = own_user_id;

	if own_member_id is null then
		raise exception 'delete_my_account: no signed-in member'
			using errcode = 'insufficient_privilege';
	end if;

	-- First, while the row is still linked to the caller: the trigger on member_internal_roles records each removed
	-- role in the audit log with the caller as the one who did it.
	delete from public.member_internal_roles where member_id = own_member_id;
	delete from public.notifications where member_id = own_member_id;
	delete from public.notification_preferences where member_id = own_member_id;
	delete from public.push_subscriptions where member_id = own_member_id;

	-- The rank and whether the person is still in the server stay: they are facts about the Discord account that the
	-- moderators need, not something the member filled in. A new card token makes the old QR code worthless.
	update public.members
	set
		auth_user_id = null,
		discord_name = 'Verwijderd lid',
		discord_handle = '',
		discord_avatar_url = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		card_token = gen_random_uuid()
	where id = own_member_id;

	-- The Auth user goes too, with its sessions and refresh tokens (they cascade). An access token already handed out
	-- stays valid until it expires (about an hour), but it no longer belongs to any member, so RLS gives it nothing.
	delete from auth.users where id = own_user_id;
end;
$$;
