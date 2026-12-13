-- pgTAP tests for deleting your own account (migration delete_my_account): the member's personal data, internal
-- roles, notifications and Auth user go; the members row stays with its Discord ID as "Verwijderd lid"; another
-- member is untouched; and only a signed-in member can call it, for himself alone. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(17);

-- Two test people with a filled-in profile, a role, a notification, a choice and an install each. Created as the
-- database owner, so RLS does not get in the way here.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values
	('d0000000-0000-4000-8000-000000000001', 'pgtap-delete-1@test.invalid', '{"provider": "email"}', '{}'),
	('d0000000-0000-4000-8000-000000000002', 'pgtap-delete-2@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (
	discord_id,
	auth_user_id,
	discord_name,
	discord_handle,
	discord_avatar_url,
	rank,
	display_name,
	favourite_anime,
	card_photo,
	show_on_thank_you_wall,
	shows_in_who_goes,
	about
)
values
	('60000000000000001', 'd0000000-0000-4000-8000-000000000001', 'Name Surname', 'delete_leaving', 'https://cdn.test.invalid/1.png', 'stand_staff', 'Name S.', 'Frieren', 'amelia', true, true, 'Ik sta graag op de stand.'),
	('60000000000000002', 'd0000000-0000-4000-8000-000000000002', 'Name Surname', 'delete_staying', 'https://cdn.test.invalid/2.png', 'member', 'Name S.', 'Frieren', 'discord', true, true, 'Ik kijk vooral slice of life.');

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle in ('delete_leaving', 'delete_staying');

insert into public.notifications (member_id, kind, title)
select id, 'events', 'Nieuw evenement' from public.members where discord_handle in ('delete_leaving', 'delete_staying');

insert into public.notification_preferences (member_id, kind, push)
select id, 'surveys', false from public.members where discord_handle in ('delete_leaving', 'delete_staying');

insert into public.push_subscriptions (member_id, endpoint, p256dh_key, auth_secret)
select id, 'https://push.test.invalid/' || discord_handle, 'p256dh', 'auth'
from public.members
where discord_handle in ('delete_leaving', 'delete_staying');

-- The leaving member shows a banner on their team card.
update public.members
set card_banner_path = id::text || '/banner.webp', shows_card_banner = true
where discord_handle = 'delete_leaving';

-- The leaving member's id and card token before the deletion, to find the row and compare afterwards.
create temporary table leaving as
select id, card_token from public.members where discord_handle = 'delete_leaving';

-- Signs in as a test user: puts their user id in the JWT claims (what auth.uid() reads) and switches to the
-- authenticated role, as a request from the browser would.
create function pg_temp.sign_in(user_id uuid)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
	set local role authenticated;
end;
$$;



-- ---------------------------------------------------------------------------------------------------
-- Who may call it (2)
-- ---------------------------------------------------------------------------------------------------

set local role anon;
select throws_ok(
	$$ select public.delete_my_account() $$,
	'42501',
	null,
	'someone who is not signed in cannot call it'
);
reset role;

-- A signed-in user without a members row has no account to delete.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('d0000000-0000-4000-8000-000000000003', 'pgtap-delete-3@test.invalid', '{"provider": "email"}', '{}');
select pg_temp.sign_in('d0000000-0000-4000-8000-000000000003');
select throws_ok(
	$$ select public.delete_my_account() $$,
	'42501',
	null,
	'a signed-in user without a members row deletes nothing'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- The leaving member deletes his account (15)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('d0000000-0000-4000-8000-000000000001');
select lives_ok($$ select public.delete_my_account() $$, 'a member deletes his own account');
reset role;
select set_config('request.jwt.claims', '', true);

select is(
	(select discord_id from public.members where id = (select id from leaving)),
	'60000000000000001',
	'the members row stays with its Discord ID, for warns, notes and bans'
);
select is(
	(select discord_name from public.members where id = (select id from leaving)),
	'Verwijderd lid',
	'the name becomes "Verwijderd lid"'
);
select ok(
	(
		select auth_user_id is null
			and discord_handle = ''
			and discord_avatar_url is null
			and display_name is null
			and favourite_anime is null
			and about is null
			and card_photo = 'discord'
			and not show_on_thank_you_wall
			and not shows_in_who_goes
			and card_banner_path is null
			and not shows_card_banner
			and deleted_at is not null
		from public.members
		where id = (select id from leaving)
	),
	'the handle, photo, banner and everything the member filled in are gone, and the row is marked as deleted'
);
select isnt(
	(select card_token from public.members where id = (select id from leaving)),
	(select card_token from leaving),
	'the card gets a new token, so the old QR code no longer works'
);
select is(
	(select count(*)::int from auth.users where id = 'd0000000-0000-4000-8000-000000000001'),
	0,
	'the Auth user is gone, so signing in again starts fresh'
);
select is(
	(select count(*)::int from public.member_internal_roles where member_id = (select id from leaving)),
	0,
	'the internal roles are gone'
);
select is(
	(select count(*)::int from public.notifications where member_id = (select id from leaving)),
	0,
	'the notifications are gone'
);
select is(
	(select count(*)::int from public.notification_preferences where member_id = (select id from leaving)),
	0,
	'the notification choices are gone'
);
select is(
	(select count(*)::int from public.push_subscriptions where member_id = (select id from leaving)),
	0,
	'the installs for push are gone'
);
select ok(
	exists (
		select 1
		from public.audit_log
		where action = 'internal_role_revoked'
			and subject_member_id = (select id from leaving)
			and actor_member_id = (select id from leaving)
	),
	'the removed role is in the audit log, done by the member himself'
);

-- The other member is untouched.
select ok(
	(
		select auth_user_id = 'd0000000-0000-4000-8000-000000000002'
			and discord_name = 'Name Surname'
			and discord_handle = 'delete_staying'
			and display_name = 'Name S.'
			and favourite_anime = 'Frieren'
			and about = 'Ik kijk vooral slice of life.'
			and show_on_thank_you_wall
			and shows_in_who_goes
		from public.members
		where discord_handle = 'delete_staying'
	),
	'another member keeps his profile'
);
select is(
	(
		select (select count(*) from public.member_internal_roles where member_id = staying.id)
			+ (select count(*) from public.notifications where member_id = staying.id)
			+ (select count(*) from public.notification_preferences where member_id = staying.id)
			+ (select count(*) from public.push_subscriptions where member_id = staying.id)
		from public.members as staying
		where staying.discord_handle = 'delete_staying'
	)::int,
	4,
	'another member keeps his role, notification, choice and install'
);
select is(
	(select count(*)::int from auth.users where id = 'd0000000-0000-4000-8000-000000000002'),
	1,
	'another member keeps his Auth user'
);

-- Signing in again with Discord links a new Auth user to the same Discord ID, with an empty profile.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'd0000000-0000-4000-8000-000000000004',
	'pgtap-delete-4@test.invalid',
	'{"provider": "discord"}',
	'{"provider_id": "60000000000000001", "full_name": "back_again"}'
);
select ok(
	(
		select auth_user_id = 'd0000000-0000-4000-8000-000000000004'
			and display_name is null
			and favourite_anime is null
			and deleted_at is null
		from public.members
		where discord_id = '60000000000000001'
	),
	'signing in again with Discord links the same Discord ID to a fresh profile, no longer marked as deleted'
);

select * from finish();

rollback;
