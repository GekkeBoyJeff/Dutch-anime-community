-- pgTAP tests for the notifications of new mail and new forms (migration notify_new_forms_and_name_the_mailbox): that a
-- mail that came in names its mailbox and, under it, the organisation of the con contact who sent it (the first by name
-- when the address belongs to several, migration name_the_same_organisation_in_new_mail), else the sender's name, else
-- their address, then the subject; that a form from the site tells whoever may use "Formulieren" and nobody
-- else, with its subject, the sender's name and the form's name, leading to the form; and that nobody calls the
-- trigger's function. Everything runs in one transaction that is rolled back at the end; it makes its own people,
-- mailbox, con and forms.

begin;

select plan(10);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a mailbox and a con, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ee000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-notify-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7990000000000000' || person.number,
	('ee000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'nn_holder', 'yakuza'),
		(2, 'nn_oyabun', 'oyabun'),
		(3, 'nn_member', 'member')
) as person (number, handle, rank);

insert into public.mailboxes (address)
values ('pgtap-nn@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-nn@dutchanimecommunity.nl' and member.discord_handle = 'nn_holder';

insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Comic Con pgtap', 'CC', true, false, 'Utrecht');

insert into public.convention_contacts (convention_id, name, role, organisation, email)
select id, 'Name Surname', 'Standhouders', ' Jaarbeurs pgtap ', 'events@jaarbeurs-pgtap.invalid'
from public.conventions
where name = 'Comic Con pgtap';

-- One address of two organisations, the later one first by name.
insert into public.convention_contacts (convention_id, name, role, organisation, email)
select conventions.id, 'Name Surname', 'Planning', organisation.name, 'gedeeld@pgtap.invalid'
from public.conventions
cross join (values (1, 'Zuid pgtap'), (2, 'Noord pgtap')) as organisation (position, name)
where conventions.name = 'Comic Con pgtap'
order by organisation.position;

-- A mail that came in to the mailbox, with the subject it is found by.
create function pg_temp.receive(from_address text, from_name text, subject text)
returns void
language sql
security definer
as $$
	insert into public.mail_messages (direction, mailbox_id, message_id, from_address, from_name, to_address, subject, body)
	select 'in', id, '<' || md5(subject) || '@pgtap.invalid>', from_address, from_name, address, subject, 'Hoi'
	from public.mailboxes
	where address = 'pgtap-nn@dutchanimecommunity.nl';
$$;

-- What a test person was told, kind, title and body, about the mail or form whose body ends in this text.
create function pg_temp.told(handle text, body_end text)
returns table (kind text, title text, body text)
language sql
security definer
as $$
	select notification.kind::text, notification.title, notification.body
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.body like '%' || body_end;
$$;

-- A form from the site, as submit_form_message() stores it.
create function pg_temp.submit(name text, form_name text, subject text)
returns void
language sql
security definer
as $$
	insert into public.form_messages (topic, form_name, page, name, email, subject, message)
	values ('help_mee', form_name, '/help-mee/', name, 'iemand@pgtap.invalid', subject, 'Ik help graag');
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. A new mail
-- ---------------------------------------------------------------------------------------------------

select pg_temp.receive('Events@Jaarbeurs-pgtap.invalid', 'Name Surname', 'Standhuur pgtap');
select pg_temp.receive('iemand@pgtap.invalid', ' Name Surname ', 'Vraag pgtap');
select pg_temp.receive('naamloos@pgtap.invalid', null, 'Zonder naam pgtap');
select pg_temp.receive('leeg@pgtap.invalid', 'Leeg pgtap', '');
select pg_temp.receive('gedeeld@pgtap.invalid', 'Name Surname', 'Gedeeld pgtap');

select results_eq(
	$$ select * from pg_temp.told('nn_holder', 'Standhuur pgtap') $$,
	$$ values ('mail', 'Nieuwe mail op pgtap-nn@', 'Jaarbeurs pgtap · Standhuur pgtap') $$,
	'a mail names its mailbox, then the organisation of the con contact who sent it and the subject'
);

select results_eq(
	$$ select body from pg_temp.told('nn_holder', 'Vraag pgtap') $$,
	$$ values ('Name Surname · Vraag pgtap') $$,
	'a mail from someone who is no contact of a con names the sender'
);

select results_eq(
	$$ select body from pg_temp.told('nn_holder', 'Zonder naam pgtap') $$,
	$$ values ('naamloos@pgtap.invalid · Zonder naam pgtap') $$,
	'a mail without the sender''s name names their address'
);

select results_eq(
	$$ select body from pg_temp.told('nn_holder', 'Leeg pgtap') $$,
	$$ values ('Leeg pgtap') $$,
	'a mail without a subject names only the sender'
);

select results_eq(
	$$ select body from pg_temp.told('nn_holder', 'Gedeeld pgtap') $$,
	$$ values ('Noord pgtap · Gedeeld pgtap') $$,
	'an address of two organisations names the first by name, as the list of Mail does'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. A new form
-- ---------------------------------------------------------------------------------------------------

select pg_temp.submit('Naam pgtap', 'Help mee', 'Ik wil helpen pgtap');
select pg_temp.submit('Zonder formulier pgtap', null, 'Een vraag pgtap');

select results_eq(
	$$ select * from pg_temp.told('nn_oyabun', 'Help mee') $$,
	$$ values ('forms', 'Nieuw formulier: Ik wil helpen pgtap', 'Naam pgtap · Help mee') $$,
	'a form tells whoever may use Formulieren its subject, who sent it and the name of the form'
);

select is(
	(select href from public.notifications where title = 'Nieuw formulier: Ik wil helpen pgtap'),
	'/dashboard/berichten/?id=' || (select id from public.form_messages where subject = 'Ik wil helpen pgtap'),
	'the notification leads to the form'
);

select results_eq(
	$$ select body from pg_temp.told('nn_oyabun', 'Zonder formulier pgtap') $$,
	$$ values ('Zonder formulier pgtap') $$,
	'a form without a name names only who sent it'
);

select is(
	(
		select count(*)::integer
		from public.notifications as notification
		join public.members as member on member.id = notification.member_id
		where notification.kind = 'forms' and member.discord_handle in ('nn_holder', 'nn_member')
	),
	0,
	'nobody else hears about a form, not the holder of a mailbox either'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. Who may call what
-- ---------------------------------------------------------------------------------------------------

select ok(
	not has_function_privilege('authenticated', 'private.notify_new_form()', 'execute')
		and not has_function_privilege('anon', 'private.notify_new_form()', 'execute'),
	'nobody calls the trigger''s function'
);

select * from finish();

rollback;
