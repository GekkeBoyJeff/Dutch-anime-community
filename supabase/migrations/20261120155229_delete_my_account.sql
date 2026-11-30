-- Deleting your own account, from Jij › Gegevens. A member may remove everything DAC keeps about them, except
-- what keeps the Discord server safe: warns, notes and bans stay on the Discord ID (decision V31). What other
-- modules keep for the books (money, rosters, scans, posts) stays too, under the name "Verwijderd lid".
--
-- That is why the members row is not deleted but emptied: its Discord ID stays, so warns, notes and bans still
-- find it, and rows in later modules that point at the member keep pointing at "Verwijderd lid". Everything else
-- about the person goes, and so does their Auth user, so signing in again with Discord starts fresh: the sign-in
-- trigger (link_member_to_auth_user) finds the Discord ID and links a new, empty profile to it.


-- RPC for Jij › Gegevens: deletes the signed-in member's account. It takes no argument on purpose: it can only
-- ever delete the account of whoever calls it, so nobody can delete someone else's.
--
-- SECURITY DEFINER because a member may not do these steps himself: he cannot write the Discord fields or the card
-- token of members (no column grant), cannot remove his own internal roles (only Beheer can) and cannot touch
-- auth.users. The steps run in one transaction: if one fails, nothing is deleted.
--
-- Every later module that keeps something about a member must extend this function in its own migration
-- (create or replace): delete what is personal (signups, waitlists, survey answers in their name, …) and keep
-- what must stay (money, rosters, scans and posts point at the emptied row and so show "Verwijderd lid"; warns,
-- notes and bans stay on the Discord ID). Its pgTAP test (supabase/tests/delete_my_account.test.sql) grows with it.
create function public.delete_my_account()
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
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		card_token = gen_random_uuid()
	where id = own_member_id;

	-- The Auth user goes too, with its sessions and refresh tokens (they cascade). An access token already handed out
	-- stays valid until it expires (about an hour), but it no longer belongs to any member, so RLS gives it nothing.
	delete from auth.users where id = own_user_id;
end;
$$;

revoke all on function public.delete_my_account() from public, anon, authenticated, service_role;
grant execute on function public.delete_my_account() to authenticated;
