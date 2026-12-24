-- pgTAP tests for the mailboxes a member sends new mail from (migrations list_own_mailboxes and
-- let_yakuza_hold_mailboxes): each member gets only the mailboxes they hold, with the names of the others who hold them;
-- a web developer who holds none gets none, also though they may read and answer every mailbox; and a holder who falls
-- below yakuza gets none and is no longer named as another holder. Everything runs in one transaction that is rolled back at the end; it makes
-- its own people and mailboxes.

begin;
\ir test_people.psql

select plan(7);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('om_first', 'yakuza');
select pg_temp.make_member('om_second', 'yakuza');
select pg_temp.make_member('om_developer', 'yakuza', 'web_developer');
select pg_temp.make_member('om_member', 'yakuza');
update public.members set display_name = person.display_name
from (values ('om_first', 'First Holder'), ('om_second', 'Second Holder'), ('om_member', 'Plain Member')) as person (handle, display_name)
where discord_handle = person.handle;

insert into public.mailboxes (address)
values
	('pgtap-om-shared@dutchanimecommunity.nl'),
	('pgtap-om-alone@dutchanimecommunity.nl'),
	('pgtap-om-nobody@dutchanimecommunity.nl');

-- The shared mailbox is held by both holders, the other one by the first alone; nobody holds the third.
insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
join public.members as member on (mailbox.address, member.discord_handle) in (
	('pgtap-om-shared@dutchanimecommunity.nl', 'om_first'),
	('pgtap-om-shared@dutchanimecommunity.nl', 'om_second'),
	('pgtap-om-alone@dutchanimecommunity.nl', 'om_first')
);

-- The mailboxes this test made, as the signed-in person gets them.
create function pg_temp.test_mailboxes()
returns table (address text, other_holders text[])
language sql
as $$
	select address, other_holders from public.list_own_mailboxes() where address like 'pgtap-om-%';
$$;


-- ---------------------------------------------------------------------------------------------------
-- Who gets which
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('om_first');

select results_eq(
	$$ select * from pg_temp.test_mailboxes() $$,
	$$ values
		('pgtap-om-alone@dutchanimecommunity.nl', '{}'::text[]),
		('pgtap-om-shared@dutchanimecommunity.nl', array['Second Holder']) $$,
	'a holder gets each mailbox they hold, with the names of the others who hold it'
);

select pg_temp.sign_in('om_second');

select results_eq(
	$$ select * from pg_temp.test_mailboxes() $$,
	$$ values ('pgtap-om-shared@dutchanimecommunity.nl', array['First Holder']) $$,
	'and not a mailbox someone else holds alone'
);

select pg_temp.sign_in('om_developer');

select is(
	(select count(*)::integer from pg_temp.test_mailboxes()),
	0,
	'a web developer who holds no mailbox gets none, also though they may answer every mailbox'
);

select pg_temp.sign_in('om_member');

select is(
	(select count(*)::integer from pg_temp.test_mailboxes()),
	0,
	'a member who holds no mailbox gets none'
);

reset role;

-- The second holder falls below yakuza, which ends their holding.
update public.members set rank = 'trial_yakuza' where discord_handle = 'om_second';

select pg_temp.sign_in('om_first');

select results_eq(
	$$ select * from pg_temp.test_mailboxes() $$,
	$$ values
		('pgtap-om-alone@dutchanimecommunity.nl', '{}'::text[]),
		('pgtap-om-shared@dutchanimecommunity.nl', '{}'::text[]) $$,
	'a holder below yakuza is no longer named beside the others'
);

select pg_temp.sign_in('om_second');

select is(
	(select count(*)::integer from pg_temp.test_mailboxes()),
	0,
	'and gets no mailbox to send from'
);

reset role;

select is(
	(select has_function_privilege('anon', 'public.list_own_mailboxes()', 'execute')),
	false,
	'a visitor who is not signed in may not ask'
);

select * from finish();

rollback;
