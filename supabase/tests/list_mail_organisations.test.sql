-- pgTAP tests for the organisations of the cons in Mail (migration list_mail_organisations): whoever answers mail or
-- forms gets each organisation's addresses once, with the name and role behind each, and without the contacts that have
-- no organisation or no address; anyone else gets none. Everything runs in one transaction that is rolled back at the
-- end; it makes its own people, mailbox and cons.

begin;

select plan(6);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a mailbox and cons, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ec000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-organisations-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7960000000000000' || person.number,
	('ec000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'mo_holder', 'yakuza'),
		(2, 'mo_developer', 'member'),
		(3, 'mo_oyabun', 'oyabun'),
		(4, 'mo_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'mo_developer';

insert into public.mailboxes (address)
values ('pgtap-mo@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-mo@dutchanimecommunity.nl' and member.discord_handle = 'mo_holder';

-- Two cons: Jaarbeurs Utrecht is the organisation of two contacts, one of them at both cons; a contact without an
-- organisation and one without an address are no organisation's.
insert into public.conventions (name, short_name, has_stand, has_events, place)
values
	('Comic Con pgtap', 'CC', true, false, 'Utrecht'),
	('Winter Con pgtap', 'WC', true, false, 'Utrecht');

insert into public.convention_contacts (convention_id, name, role, organisation, email)
select convention.id, contact.name, contact.role, contact.organisation, contact.email
from public.conventions as convention
join (
	values
		('Comic Con pgtap', 'Mark Peters', 'Standhouders', 'Jaarbeurs Utrecht', 'Mark@Jaarbeurs.invalid'),
		('Comic Con pgtap', 'Planning', 'Planning', 'Jaarbeurs Utrecht', 'planning@jaarbeurs.invalid'),
		('Comic Con pgtap', 'Sanne Visser', 'Programma', null, 'programma@comiccon.invalid'),
		('Comic Con pgtap', 'Joost', 'Pers', 'Comic Con', null),
		('Winter Con pgtap', 'Mark Peters', 'Standhouders', 'Jaarbeurs Utrecht', 'mark@jaarbeurs.invalid')
) as contact (convention, name, role, organisation, email) on contact.convention = convention.name;

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads) and the authenticated role.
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

-- The organisations this test made, as the signed-in person gets them.
create function pg_temp.test_organisations()
returns table (organisation text, address text, name text, role text)
language sql
as $$
	select * from public.list_mail_organisations() where address like '%.invalid';
$$;


-- ---------------------------------------------------------------------------------------------------
-- Who gets them
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mo_holder');

select results_eq(
	$$ select * from pg_temp.test_organisations() $$,
	$$ values
		('Jaarbeurs Utrecht', 'mark@jaarbeurs.invalid', 'Mark Peters', 'Standhouders'),
		('Jaarbeurs Utrecht', 'planning@jaarbeurs.invalid', 'Planning', 'Planning') $$,
	'whoever holds a mailbox gets each organisation''s addresses once, without the contacts that have no organisation or address'
);

select pg_temp.sign_in('mo_developer');

select is(
	(select count(*)::integer from pg_temp.test_organisations()),
	2,
	'a web developer gets them too'
);

select pg_temp.sign_in('mo_oyabun');

select is(
	(select count(*)::integer from pg_temp.test_organisations()),
	2,
	'and the Oyabun, who answers the forms'
);

select pg_temp.sign_in('mo_member');

select is(
	(select count(*)::integer from public.list_mail_organisations()),
	0,
	'a member who answers no mail gets none'
);

select ok(
	not has_function_privilege('anon', 'public.list_mail_organisations()', 'execute'),
	'someone who is not signed in may not ask'
);

select ok(
	not has_function_privilege('service_role', 'public.list_mail_organisations()', 'execute'),
	'nor may mail-sync, which needs no organisations'
);

select * from finish();

rollback;
