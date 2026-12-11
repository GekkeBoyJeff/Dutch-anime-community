-- pgTAP tests for removing uploads nothing points at (migration allow_removing_unused_uploads): a member removes their
-- own receipt while no claim or cost points at it, never someone else's; whoever may change Apps removes a Pictionary
-- picture no hint shows, with its widths, but never one a hint shows; a member without Apps reads and removes no picture;
-- and the two helpers may be called only by a signed-in member. Everything runs in one transaction that is rolled back at the
-- end.

begin;

select plan(10);

-- ---------------------------------------------------------------------------------------------------
-- Test people, files, a claim, a cost and a hint, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000003' || lpad(number::text, 2, '0'))::uuid, 'pgtap-aru' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4300000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000003' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'aru_staff', 'stand_staff'),
		(2, 'aru_staff2', 'stand_staff'),
		(3, 'aru_member', 'member')
) as person (number, handle, rank);

create function pg_temp.member_id(handle text)
returns bigint
language sql
as $$
	select id from public.members where discord_handle = handle;
$$;

insert into storage.objects (bucket_id, name)
select 'receipts', pg_temp.member_id(file.handle) || '/' || file.name
from (
	values
		('aru_staff', 'unused.jpg'),
		('aru_staff', 'claimed.jpg'),
		('aru_staff', 'costed.jpg'),
		('aru_staff2', 'other.jpg')
) as file (handle, name);

insert into public.expense_claims (member_id, description, amount_cents, receipt_date, receipt_path)
values (pg_temp.member_id('aru_staff'), 'Treinkaartje', 1840, current_date, pg_temp.member_id('aru_staff') || '/claimed.jpg');

insert into public.costs (description, category, amount_cents, spent_on, paid_with, receipt_path)
values ('Snacks', 'print', 500, current_date, 'cash', pg_temp.member_id('aru_staff') || '/costed.jpg');

insert into storage.objects (bucket_id, name)
values
	('pictionary-pictures', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp'),
	('pictionary-pictures', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-640.webp'),
	('pictionary-pictures', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp'),
	('pictionary-pictures', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-640.webp'),
	('pictionary-pictures', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp');

insert into public.pictionary_anime (mal_id, hints)
values (
	999999901,
	jsonb_build_array(
		jsonb_build_object(
			'text', 'Een duivelsvrucht',
			'search', 'A devil fruit',
			'picture', 'https://example.supabase.co/storage/v1/object/public/pictionary-pictures/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp'
		),
		jsonb_build_object('text', 'Een strohoed', 'search', 'A straw hat'),
		jsonb_build_object('text', 'Een schip', 'search', 'A ship')
	)
);

-- Removes files as whoever is signed in, and says how many went. Supabase refuses deletes from storage tables unless
-- this setting allows them for the test; RLS still decides which rows someone may remove.
create function pg_temp.remove(bucket text, file_names text[])
returns integer
language plpgsql
as $$
declare
	removed integer;
begin
	perform set_config('storage.allow_delete_query', 'true', true);
	delete from storage.objects where bucket_id = bucket and name = any (file_names);
	get diagnostics removed = row_count;
	return removed;
end;
$$;

create function pg_temp.sign_in(handle text)
returns void
language plpgsql
as $$
declare
	user_id uuid;
begin
	reset role;
	select auth_user_id into user_id from public.members where discord_handle = handle;
	perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
	set local role authenticated;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- Receipts
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('aru_staff');

select is(
	pg_temp.remove('receipts', array[pg_temp.member_id('aru_staff') || '/unused.jpg']),
	1,
	'a member removes their own receipt that nothing points at'
);
select is(
	pg_temp.remove('receipts', array[pg_temp.member_id('aru_staff') || '/claimed.jpg']),
	0,
	'but not one a claim points at'
);
select is(
	pg_temp.remove('receipts', array[pg_temp.member_id('aru_staff') || '/costed.jpg']),
	0,
	'nor one a cost points at, although the member reads no costs'
);
select is(
	pg_temp.remove('receipts', array[pg_temp.member_id('aru_staff2') || '/other.jpg']),
	0,
	'nor someone else''s receipt'
);


-- ---------------------------------------------------------------------------------------------------
-- Pictionary pictures
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.remove('pictionary-pictures', array['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-640.webp']),
	2,
	'whoever may change Apps removes a picture no hint shows, with its widths'
);
select is(
	pg_temp.remove('pictionary-pictures', array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp']),
	0,
	'but not a picture a hint shows'
);
select is(
	pg_temp.remove('pictionary-pictures', array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-640.webp']),
	0,
	'nor one of its widths'
);

select pg_temp.sign_in('aru_member');
select is(
	pg_temp.remove('pictionary-pictures', array['cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp']),
	0,
	'a member without Apps removes no picture'
);

select is(
	(select count(*)::int from storage.objects where bucket_id = 'pictionary-pictures'),
	0,
	'nor reads the rows of the pictures, which the public address does not need'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- Who may call the helpers
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role, has_function_privilege(role, 'private.is_receipt_used(text)', 'execute'),
			has_function_privilege(role, 'private.is_pictionary_picture_used(text)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false)$$,
	'only a signed-in member calls the helpers, which the storage rules ask'
);

select * from finish();

rollback;
