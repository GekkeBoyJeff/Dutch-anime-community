-- pgTAP tests for removing uploads nothing points at (migration allow_removing_unused_uploads): a member removes their
-- own receipt while no claim or cost points at it, never someone else's, and the helper may be called only by a
-- signed-in member. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(5);

-- ---------------------------------------------------------------------------------------------------
-- Test people, files, a claim and a cost, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000003' || lpad(number::text, 2, '0'))::uuid, 'pgtap-aru' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4300000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000003' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'aru_staff', 'stand_staff'),
		(2, 'aru_staff2', 'stand_staff')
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
-- Who may call the helper
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role, has_function_privilege(role, 'private.is_receipt_used(text)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false), ('authenticated', true), ('service_role', false)$$,
	'only a signed-in member calls the helper, which the storage rule asks'
);

select * from finish();

rollback;
