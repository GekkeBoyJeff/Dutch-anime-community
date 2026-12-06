-- Deleting your account wipes your name, username and photo and keeps only your Discord ID, as the screens promise ("Het
-- staat dan alleen op je Discord-ID, niet meer op je naam"). But someone who stays in the Discord server got them back at
-- Amelia's next push of the server's people: save_member_file() wrote every name it was given. Now a wiped row carries
-- deleted_at: delete_my_account() sets it, the push leaves the name, username and photo of such a row alone (it still
-- updates whether they are in the server and when they joined and were last seen), and signing in with Discord again
-- clears it, so a returning member is themselves again. Rows that still carry the wipe get the marker too.

-- When the member deleted their account; null unless they did and have not signed in since. Read like the other member
-- columns; only delete_my_account() and the sign-in trigger write it.
alter table public.members add column deleted_at timestamptz;

grant select (deleted_at) on public.members to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 1. Deleting an account marks the row
-- ---------------------------------------------------------------------------------------------------

-- As in delete_my_account (latest in add_member_about), with deleted_at = now() added to the wipe. Replacing the
-- function keeps its grants.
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
		deleted_at = now()
	where id = own_member_id;

	-- The Auth user goes too, with its sessions and refresh tokens (they cascade). An access token already handed out
	-- stays valid until it expires (about an hour), but it no longer belongs to any member, so RLS gives it nothing.
	delete from auth.users where id = own_user_id;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Signing in again clears the mark
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that runs when Supabase Auth creates a user. For a Discord sign-in it links the user to the members
-- row with that Discord ID, or creates one (rank member; the real rank comes from the Discord sync). A member who had
-- deleted their account and signs in again is a member again: deleted_at goes, and their name, username and photo come
-- from Discord as for anyone. The Discord ID is read from raw_user_meta_data, which a user can edit later, so it is
-- trusted only here, at creation, and only when raw_app_meta_data (which only the Auth server writes) says the provider
-- is Discord. An e-mail sign-up with a made-up provider_id is ignored.
create or replace function private.link_member_to_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	discord_id text := new.raw_user_meta_data ->> 'provider_id';
begin
	if new.raw_app_meta_data ->> 'provider' is distinct from 'discord' or discord_id is null then
		return new;
	end if;

	-- Discord's display name is global_name; full_name holds the username (the handle).
	insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url)
	values (
		discord_id,
		new.id,
		coalesce(new.raw_user_meta_data -> 'custom_claims' ->> 'global_name', new.raw_user_meta_data ->> 'full_name'),
		new.raw_user_meta_data ->> 'full_name',
		new.raw_user_meta_data ->> 'avatar_url'
	)
	on conflict on constraint members_discord_id_key do update set
		auth_user_id = excluded.auth_user_id,
		discord_name = excluded.discord_name,
		discord_handle = excluded.discord_handle,
		discord_avatar_url = excluded.discord_avatar_url,
		deleted_at = null;
	return new;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. Amelia's push leaves a deleted account without a name
-- ---------------------------------------------------------------------------------------------------

-- RPC for amelia-webhook only: Amelia's member file, the people in the Discord server. Adds whoever is new and updates
-- the Discord fields of whoever is known, matched on the Discord ID; rank and the member's own profile fields stay as
-- they are. A row whose account was deleted keeps its wiped name, username and photo; whether they are in the server
-- and the times still follow Discord. A function, so service_role needs no insert or update grant on the Discord ID
-- itself (an upsert through the Data API would need one). A time that is left out keeps the one that was there.
create or replace function public.save_member_file(entries jsonb)
returns integer
language sql
security definer
set search_path = ''
as $$
	with saved as (
		insert into public.members (discord_id, discord_name, discord_handle, discord_avatar_url, in_server, joined_at, last_seen_at)
		select
			entry ->> 'discord_id',
			entry ->> 'name',
			entry ->> 'handle',
			entry ->> 'avatar_url',
			coalesce((entry ->> 'in_server')::boolean, true),
			(entry ->> 'joined_at')::timestamptz,
			(entry ->> 'last_seen_at')::timestamptz
		from jsonb_array_elements(entries) as entry
		on conflict (discord_id) do update set
			discord_name = case when members.deleted_at is null then excluded.discord_name else members.discord_name end,
			discord_handle = case when members.deleted_at is null then excluded.discord_handle else members.discord_handle end,
			discord_avatar_url = case when members.deleted_at is null then excluded.discord_avatar_url else members.discord_avatar_url end,
			in_server = excluded.in_server,
			joined_at = coalesce(excluded.joined_at, members.joined_at),
			last_seen_at = coalesce(excluded.last_seen_at, members.last_seen_at)
		returning 1
	)
	select count(*)::integer from saved;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Rows that still carry the wipe
-- ---------------------------------------------------------------------------------------------------

-- What delete_my_account() leaves: the name 'Verwijderd lid', no username and no Auth user. When they deleted it is not
-- known any more, so the marker gets the moment of this migration.
update public.members
set deleted_at = now()
where discord_name = 'Verwijderd lid'
	and discord_handle = ''
	and auth_user_id is null;
