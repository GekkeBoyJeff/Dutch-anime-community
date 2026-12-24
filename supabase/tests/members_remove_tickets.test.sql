-- pgTAP tests for the dashboard without tickets (migration remove_tickets): the tables, the column of a member link and
-- the check for who may read them are gone, and a member link is added and logged without a ticket. Everything runs in
-- one transaction that is rolled back at the end.

begin;

select plan(6);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000003' || lpad(number::text, 2, '0'))::uuid, 'pgtap-rt' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4300000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000003' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'rt_yakuza', 'yakuza'),
		(2, 'rt_member', 'member'),
		(3, 'rt_member2', 'member')
) as person (number, handle, rank);

create function pg_temp.member_id(handle text)
returns bigint
language sql
as $$
	select id from public.members where discord_handle = handle;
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
-- What is gone
-- ---------------------------------------------------------------------------------------------------

select hasnt_table('public', 'tickets', 'the tickets are gone');
select hasnt_table('public', 'ticket_participants', 'and who was in them');
select hasnt_column('public', 'member_links', 'ticket_id', 'a member link points at no ticket');
select hasnt_function('private', 'can_read_tickets', 'nor is there a check for who may read tickets');

-- ---------------------------------------------------------------------------------------------------
-- A member link, and what the log says
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rt_yakuza');
select lives_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note) values (%s, %s, ''fight'', ''Ruzie over spoilers'')',
		pg_temp.member_id('rt_member'),
		pg_temp.member_id('rt_member2')
	),
	'a yakuza adds a member link'
);

reset role;
select results_eq(
	format(
		'select action, array(select key from jsonb_object_keys(details) as key order by key) from public.audit_log where subject_member_id = %s',
		pg_temp.member_id('rt_member')
	),
	$$values ('link_added', array['kind', 'other_member_id'])$$,
	'the log says who the link is with and what kind, and names no ticket'
);

select * from finish();

rollback;
