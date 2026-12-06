-- Everyone with a team card on Het team (a team rank, or the role editor or web developer) may show their own banner in
-- the band at the top of that card, instead of the gold lines of their rank. They upload it under "Jij › Gegevens" and
-- switch it on or off. This adds:
-- - private.site_roles() (the roles that build the site that a member holds) and private.is_in_team() (the one place
--   that says who is in the team), which team_members() uses, and is_in_team() also the upload policy;
-- - the public bucket card-banners (5 MB; jpeg, png or webp, never svg), one folder per member, where a member uploads
--   into and removes from their own folder only;
-- - members.card_banner_path and members.shows_card_banner, which a member writes for their own row;
-- - the banner's path in team_members(), only when it is switched on. A function's columns cannot change in place, so
--   team_members() is dropped and made anew, and its grants are given again;
-- - delete_my_account() clears both columns. The file itself cannot be removed in SQL (Supabase refuses direct deletes
--   from storage tables), so the dashboard removes the member's files through the Storage API before it calls it.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who is in the team
-- ---------------------------------------------------------------------------------------------------

-- The roles that build the site that a member holds, in order: editor and web developer, never another role such as
-- treasurer. They put someone without a team rank in the team, and Het team names them on that person's card.
create function private.site_roles(target_member bigint)
returns public.internal_role[]
language sql
stable
set search_path = ''
as $$
	select coalesce(array_agg(held.internal_role order by held.internal_role), '{}')
	from public.member_internal_roles as held
	where held.member_id = target_member and held.internal_role in ('editor', 'web_developer');
$$;

-- Only is_in_team() and team_members() call it, and they run as the owner of the tables, past their policies.
revoke all on function private.site_roles(bigint) from public, anon, authenticated, service_role;

-- Whether a member is in the team, and so has a card on Het team: a rank above member, or a role that builds the site
-- (site_roles()). team_members() lists exactly these people, and only they may upload a banner for their card.
-- SECURITY DEFINER so it answers for any member, past the policies of members and member_internal_roles, which show a
-- signed-in member only their own rows. search_path = '' so nobody can slip in a look-alike table.
create function private.is_in_team(target_member bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.members as member
		where member.id = target_member
			and (member.rank <> 'member' or private.site_roles(member.id) <> '{}')
	);
$$;

revoke all on function private.is_in_team(bigint) from public, anon, authenticated, service_role;

-- The upload policy below calls this while a member uploads, so it runs as that member.
grant execute on function private.is_in_team(bigint) to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The banners
-- ---------------------------------------------------------------------------------------------------

-- Public, because Het team is public. 5 MB, as for event photos: the browser makes a banner smaller before it uploads it,
-- so this only stops a file it could not read. svg is not allowed, because it can carry script.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-banners', 'card-banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- The Storage API needs to read a member's own files to list and remove them; the public address needs no policy.
create policy "Members read their own banners"
on storage.objects for select
to authenticated
using (
	bucket_id = 'card-banners'
	and (storage.foldername(name))[1] = (select private.current_member_id())::text
);

create policy "Team members upload a banner into their own folder"
on storage.objects for insert
to authenticated
with check (
	bucket_id = 'card-banners'
	and (storage.foldername(name))[1] = (select private.current_member_id())::text
	and (select private.is_in_team(private.current_member_id()))
);

create policy "Members remove their own banners"
on storage.objects for delete
to authenticated
using (
	bucket_id = 'card-banners'
	and (storage.foldername(name))[1] = (select private.current_member_id())::text
);


-- ---------------------------------------------------------------------------------------------------
-- 3. The banner on the member's row
-- ---------------------------------------------------------------------------------------------------

-- The banner's path in card-banners, always in the member's own folder ("<member id>/<file>"); null without one. And
-- whether the team card shows it; off, it shows the gold lines of the rank. The member writes both for their own row
-- (the policy "Members update their own profile").
alter table public.members
	add column card_banner_path text check (
		card_banner_path is null
		or (card_banner_path like id::text || '/%' and char_length(card_banner_path) <= 200)
	),
	add column shows_card_banner boolean not null default false;

grant select (card_banner_path, shows_card_banner) on public.members to authenticated;
grant update (card_banner_path, shows_card_banner) on public.members to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 4. The team for the site, with the banner
-- ---------------------------------------------------------------------------------------------------

-- As in add_member_about, with the banner's path when it is switched on, and who is in the team and their roles that
-- build the site from is_in_team() and site_roles().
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
	about text,
	banner_path text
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
		private.site_roles(member.id),
		member.favourite_anime,
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer,
		member.about,
		case when member.shows_card_banner then member.card_banner_path end
	from public.members as member
	where member.auth_user_id is not null
		and member.in_server
		and private.is_in_team(member.id)
	order by member.rank desc, coalesce(member.display_name, member.discord_name);
$$;

revoke all on function public.team_members() from public, anon, authenticated, service_role;
grant execute on function public.team_members() to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 5. Deleting an account clears the banner
-- ---------------------------------------------------------------------------------------------------

-- As in delete_my_account (latest in deleted_member_stays_without_name), with the banner's path and switch cleared.
-- Replacing the function keeps its grants.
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
		card_token = gen_random_uuid(),
		card_banner_path = null,
		shows_card_banner = false,
		deleted_at = now()
	where id = own_member_id;

	-- The Auth user goes too, with its sessions and refresh tokens (they cascade). An access token already handed out
	-- stays valid until it expires (about an hour), but it no longer belongs to any member, so RLS gives it nothing.
	delete from auth.users where id = own_user_id;
end;
$$;
