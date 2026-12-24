-- pgTAP tests for a deleted account: Amelia's member file keeps it without a name and gives it no rank, and once the
-- person signs in with Discord again, their name and rank follow Discord again. That deleting marks the row and takes
-- the internal roles is tested in me_delete_my_account.test.sql. Each group makes its own people, who sign up with
-- Discord, and reads only their rows.

begin;

select plan(9);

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

-- ===================================================================================================
-- A deleted account stays without a name: Amelia's member file keeps a deleted member who stays in the server wiped,
-- while it still updates whether they are in the server and when they joined; it still updates anyone else's name; and
-- once the person signs in with Discord again, it updates their name again.
-- ===================================================================================================

-- Two test people who signed up with Discord: one who deletes their account, one who stays. Created as the database
-- owner, through the sign-in trigger, so RLS does not get in the way here.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values
	(
		'e9000000-0000-4000-8000-000000000001',
		'pgtap-deleted-1@test.invalid',
		'{"provider": "discord"}',
		'{"provider_id": "70000000000000001", "full_name": "leaving_handle", "avatar_url": "https://cdn.test.invalid/1.png"}'
	),
	(
		'e9000000-0000-4000-8000-000000000002',
		'pgtap-deleted-2@test.invalid',
		'{"provider": "discord"}',
		'{"provider_id": "70000000000000002", "full_name": "staying_handle", "avatar_url": "https://cdn.test.invalid/2.png"}'
	);

-- The first person deletes their account; they stay in the Discord server.
select pg_temp.sign_in('e9000000-0000-4000-8000-000000000001');
select public.delete_my_account();
reset role;

select ok(
	has_column_privilege('authenticated', 'public.members', 'deleted_at', 'select')
		and not has_column_privilege('authenticated', 'public.members', 'deleted_at', 'update'),
	'the browser reads the mark and never writes it'
);

-- ---------------------------------------------------------------------------------------------------
-- Amelia's member file (4)
-- ---------------------------------------------------------------------------------------------------

set local role service_role;
select is(
	public.save_member_file('[{"discord_id": "70000000000000001", "name": "Leaving Name", "handle": "leaving_handle", "avatar_url": "https://cdn.test.invalid/1b.png", "in_server": true, "joined_at": "2026-01-02T10:00:00+00:00"}, {"discord_id": "70000000000000002", "name": "Staying Name", "handle": "staying_renamed", "avatar_url": "https://cdn.test.invalid/2b.png", "in_server": true}]'),
	2,
	'amelia-webhook pushes both people'
);
reset role;
select results_eq(
	$$ select discord_name, discord_handle, discord_avatar_url, in_server, joined_at from public.members where discord_id = '70000000000000001' $$,
	$$ values ('Verwijderd lid'::text, ''::text, null::text, true, '2026-01-02T10:00:00+00:00'::timestamptz) $$,
	'a deleted member who stays in the server stays wiped, while in_server and joined_at follow the push'
);
select results_eq(
	$$ select discord_name, discord_handle, discord_avatar_url, in_server from public.members where discord_id = '70000000000000002' $$,
	$$ values ('Staying Name'::text, 'staying_renamed'::text, 'https://cdn.test.invalid/2b.png'::text, true) $$,
	'the push still updates the name, username and photo of anyone else'
);

-- The first person signs in with Discord again, which links a new Auth user to the same Discord ID.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'e9000000-0000-4000-8000-000000000003',
	'pgtap-deleted-3@test.invalid',
	'{"provider": "discord"}',
	'{"provider_id": "70000000000000001", "full_name": "back_again", "avatar_url": "https://cdn.test.invalid/1c.png"}'
);

set local role service_role;
select public.save_member_file('[{"discord_id": "70000000000000001", "name": "Back Name", "handle": "back_again", "in_server": true}]');
reset role;
select is(
	(select discord_name from public.members where discord_id = '70000000000000001'),
	'Back Name',
	'once they are back, the push updates their name again'
);

-- ===================================================================================================
-- A deleted account keeps no rank: deleting your account takes away your rank, a role change Amelia reports later does
-- not give it back, and once the person signs in with Discord again, discord-sync sets their rank from Discord.
-- ===================================================================================================

-- A test person who signed up with Discord, created as the database owner through the sign-in trigger.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'e9100000-0000-4000-8000-000000000001',
	'pgtap-rank-1@test.invalid',
	'{"provider": "discord"}',
	'{"provider_id": "71000000000000001", "full_name": "boss_handle"}'
);

update public.members
set rank = 'oyabun', rank_synced_at = now()
where discord_id = '71000000000000001';

select pg_temp.sign_in('e9100000-0000-4000-8000-000000000001');
select public.delete_my_account();
reset role;

select results_eq(
	$$ select rank::text, rank_synced_at from public.members where discord_id = '71000000000000001' $$,
	$$ values ('member'::text, null::timestamptz) $$,
	'deleting the account takes away the rank'
);

-- Amelia reports a role change for the deleted person, the way amelia-webhook writes it.
set local role service_role;
update public.members set rank = 'oyabun', rank_synced_at = now() where discord_id = '71000000000000001';
reset role;
select is(
	(select rank::text from public.members where discord_id = '71000000000000001'),
	'member',
	'a role change from Discord does not give a deleted member a rank'
);

-- The person signs in with Discord again, which links a new Auth user to the same Discord ID.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'e9100000-0000-4000-8000-000000000002',
	'pgtap-rank-2@test.invalid',
	'{"provider": "discord"}',
	'{"provider_id": "71000000000000001", "full_name": "boss_again"}'
);
select results_eq(
	$$ select rank::text, deleted_at from public.members where discord_id = '71000000000000001' $$,
	$$ values ('member'::text, null::timestamptz) $$,
	'signing in again starts as a member, without the old rank'
);

-- discord-sync then writes the rank Discord gives.
set local role service_role;
update public.members set rank = 'yakuza', rank_synced_at = now() where discord_id = '71000000000000001';
reset role;
select is(
	(select rank::text from public.members where discord_id = '71000000000000001'),
	'yakuza',
	'once back, the rank from Discord counts again'
);

select * from finish();

rollback;
