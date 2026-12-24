-- pgTAP tests for what the Edge Function discord-sync may do (migration discord_sync): the secret key
-- (role service_role) writes the Discord fields and the rank of a member and nothing else; a signed-in
-- member still cannot change his own rank; and the table that maps Discord roles to ranks is closed to the
-- browser. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(16);

-- One test person, created as the database owner so RLS does not get in the way here.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('b0000000-0000-4000-8000-000000000001', 'pgtap-sync@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle)
values ('30000000000000001', 'b0000000-0000-4000-8000-000000000001', 'Name Surname', 'sync_member');

insert into public.discord_rank_roles (discord_role_id, rank, discord_role_name)
values ('40000000000000001', 'yakuza', 'Yakuza');


-- ---------------------------------------------------------------------------------------------------
-- The secret key: the Discord fields and the rank, nothing more (9)
-- ---------------------------------------------------------------------------------------------------

select ok(
	has_column_privilege('service_role', 'public.members', 'rank', 'update')
		and has_column_privilege('service_role', 'public.members', 'rank_synced_at', 'update')
		and has_column_privilege('service_role', 'public.members', 'in_server', 'update')
		and has_column_privilege('service_role', 'public.members', 'discord_name', 'update')
		and has_column_privilege('service_role', 'public.members', 'discord_handle', 'update')
		and has_column_privilege('service_role', 'public.members', 'discord_avatar_url', 'update'),
	'service_role may update the rank and the Discord fields'
);
select ok(
	not has_column_privilege('service_role', 'public.members', 'display_name', 'update')
		and not has_column_privilege('service_role', 'public.members', 'favourite_anime', 'update')
		and not has_column_privilege('service_role', 'public.members', 'discord_id', 'update')
		and not has_column_privilege('service_role', 'public.members', 'card_token', 'update'),
	'service_role may not update the profile fields, the Discord ID or the card token'
);
select ok(
	not has_column_privilege('service_role', 'public.members', 'card_token', 'select'),
	'service_role may not read card tokens'
);
select ok(
	not has_table_privilege('service_role', 'public.members', 'insert')
		and not has_table_privilege('service_role', 'public.members', 'delete'),
	'service_role may not add or remove members'
);

set local role service_role;
select lives_ok(
	$$
		update public.members
		set rank = 'yakuza', rank_synced_at = now(), in_server = true,
			discord_name = 'Name Surname (Yakuza)', discord_handle = 'sync_member_new', discord_avatar_url = null
		where auth_user_id = 'b0000000-0000-4000-8000-000000000001'
	$$,
	'service_role writes what discord-sync writes'
);
select throws_ok(
	$$ update public.members set display_name = 'Name Surname' where discord_id = '30000000000000001' $$,
	'42501',
	null,
	'service_role cannot change a member''s own profile fields'
);
select is(
	(select rank::text from public.discord_rank_roles where discord_role_id = '40000000000000001'),
	'yakuza',
	'service_role reads the rank table'
);
select throws_ok(
	$$ insert into public.discord_rank_roles (discord_role_id, rank) values ('40000000000000002', 'oyabun') $$,
	'42501',
	null,
	'service_role cannot change the rank table'
);
reset role;

select is(
	(select rank::text || ' ' || in_server::text || ' ' || discord_handle from public.members where discord_id = '30000000000000001'),
	'yakuza true sync_member_new',
	'the write of service_role was saved'
);


-- ---------------------------------------------------------------------------------------------------
-- The browser: the rank stays out of reach, the rank table is closed (7)
-- ---------------------------------------------------------------------------------------------------

select ok(
	not has_column_privilege('authenticated', 'public.members', 'rank', 'update')
		and not has_column_privilege('authenticated', 'public.members', 'rank_synced_at', 'update')
		and not has_column_privilege('authenticated', 'public.members', 'in_server', 'update'),
	'authenticated may still not update the rank, the sync time or in_server'
);

select set_config('request.jwt.claims', '{"sub": "b0000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(
	$$ update public.members set rank = 'oyabun' where discord_id = '30000000000000001' $$,
	'42501',
	null,
	'a signed-in member cannot change his own rank'
);
select throws_ok(
	$$ update public.members set in_server = true where discord_id = '30000000000000001' $$,
	'42501',
	null,
	'a signed-in member cannot mark himself as in the server'
);
select throws_ok(
	$$ select * from public.discord_rank_roles $$,
	'42501',
	null,
	'a signed-in member cannot read the rank table'
);
select throws_ok(
	$$ insert into public.discord_rank_roles (discord_role_id, rank) values ('40000000000000003', 'oyabun') $$,
	'42501',
	null,
	'a signed-in member cannot add a rank role'
);
reset role;
select set_config('request.jwt.claims', '', true);

set local role anon;
select throws_ok($$ select * from public.discord_rank_roles $$, '42501', null, 'anon cannot read the rank table');
reset role;

select is(
	(select rank::text from public.members where discord_id = '30000000000000001'),
	'yakuza',
	'the rank is still the one Discord gave'
);

select * from finish();

rollback;
