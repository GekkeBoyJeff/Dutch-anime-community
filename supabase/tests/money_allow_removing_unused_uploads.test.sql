-- pgTAP tests for removing uploads nothing points at (migration allow_removing_unused_uploads): a member removes their
-- own receipt while no claim or cost points at it, never someone else's, and the helper may be called only by a
-- signed-in member. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(6);

-- ---------------------------------------------------------------------------------------------------
-- Test people, files, a claim and a cost, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('aru_staff', 'stand_staff');
select pg_temp.make_member('aru_staff2', 'stand_staff');
select pg_temp.make_member('aru_treasurer', internal_role => 'treasurer');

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

-- The treasurer reads every receipt, so only the part of the rule that says "from your own folder" keeps them from
-- removing another member's.
select pg_temp.sign_in('aru_treasurer');
select is(
	pg_temp.remove('receipts', array[pg_temp.member_id('aru_staff2') || '/other.jpg']),
	0,
	'nor does the treasurer, who reads every receipt, remove someone else''s'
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
