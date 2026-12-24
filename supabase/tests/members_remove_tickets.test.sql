-- pgTAP tests for the dashboard without tickets (migration remove_tickets): the tables, the column of a member link and
-- the check for who may read them are gone, and a member link is added and logged without a ticket. Everything runs in
-- one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(6);

-- ---------------------------------------------------------------------------------------------------
-- Test people
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('rt_yakuza', 'yakuza');
select pg_temp.make_member('rt_member');
select pg_temp.make_member('rt_member2');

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
