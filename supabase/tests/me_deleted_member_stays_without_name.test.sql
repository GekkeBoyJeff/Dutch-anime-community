-- pgTAP tests for a deleted account staying without a name (migration deleted_member_stays_without_name): Amelia's
-- member file keeps a deleted member who stays in the server wiped, while it still updates whether they are in the
-- server and when they joined; it still updates anyone else's name; and once the person signs in with Discord again,
-- it updates their name again. That deleting marks the row and signing in clears the mark is tested with
-- delete_my_account. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(5);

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

select * from finish();

rollback;
