-- pgTAP tests for a deleted account keeping no rank (migration deleted_members_lose_their_rank): deleting your account
-- takes away your rank, a role change Amelia reports later does not give it back, and once the person signs in with
-- Discord again, discord-sync sets their rank from Discord. That the internal roles go is tested with delete_my_account.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(4);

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
