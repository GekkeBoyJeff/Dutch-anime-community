-- Finishing your card: after the first sign-in a member goes through a few steps (their name, their photo, their
-- favourite anime, for the team a few words about themselves, and whether they want notifications). Each answered step
-- is kept on their own row, because an answer can be "no": nothing else in the database tells "I have no favourite" from
-- "not asked yet". What is not in the list stands on Start as still to do.
--   1. The steps, and the column that keeps the answered ones. A member reads and changes it on their own row only, as
--      the rest of their profile (the policies on members, and a column grant).
--   2. Whoever has an account already has a card, so for them every step counts as answered. Someone the Discord bot or a
--      yakuza added, who never signed in, still gets the steps at their first sign-in.
--   3. Deleting an account empties the list with the rest of the profile, so the steps come back if they ever return.
--   4. "Over jou" may be 280 characters instead of 200: the step leaves room for two sentences.

create type public.card_step as enum ('name', 'photo', 'anime', 'about', 'notifications');

alter table public.members add column answered_card_steps public.card_step[] not null default '{}';

grant select (answered_card_steps), update (answered_card_steps) on public.members to authenticated;

update public.members
set answered_card_steps = enum_range(null::public.card_step)
where auth_user_id is not null;

create or replace function private.remove_site_account(target_member bigint) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	account uuid;
begin
	select auth_user_id into account from public.members where id = target_member;

	delete from public.member_internal_roles where member_id = target_member;
	delete from public.notifications where member_id = target_member;
	delete from public.notification_preferences where member_id = target_member;
	delete from public.push_subscriptions where member_id = target_member;
	delete from public.mail_closings where member_id = target_member;

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		shows_in_who_goes = false,
		answered_card_steps = '{}',
		card_token = gen_random_uuid()
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;

alter table public.members
	drop constraint members_about_check,
	add constraint members_about_check check (char_length(about) between 1 and 280);
