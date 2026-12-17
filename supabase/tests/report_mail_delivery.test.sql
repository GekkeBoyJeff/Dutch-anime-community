-- pgTAP tests for delivery reports (migration report_mail_delivery): that report_mail_delivery marks the answer a report
-- is about, delayed or failed with the server's reason, and tells whoever reads the mailbox once; that a failure is
-- final; that a report about no answer of the mailbox changes nothing; that a new mail still tells the same people as
-- before; that whoever reads an answer sees how its delivery went; and that only mail-sync reports.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, mailboxes and mail.

begin;

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- Test people, mailboxes and mail, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ea000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-delivery-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7980000000000000' || person.number,
	('ea000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'rd_holder', 'yakuza'),
		(2, 'rd_developer', 'member'),
		(3, 'rd_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'rd_developer';

-- rd_holder holds mailbox a; nobody holds b, so its mail goes to the web developers.
insert into public.mailboxes (address)
values
	('pgtap-rd-a@dutchanimecommunity.nl'),
	('pgtap-rd-b@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-rd-a@dutchanimecommunity.nl' and member.discord_handle = 'rd_holder';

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

-- mail-sync: the secret key, which runs as service_role.
create function pg_temp.as_mail_sync()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
	set local role service_role;
end;
$$;

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- The lookups below read as the owner, whoever is signed in.
create function pg_temp.mailbox_id(letter text)
returns bigint
language sql
security definer
as $$
	select id from public.mailboxes where address = 'pgtap-rd-' || letter || '@dutchanimecommunity.nl';
$$;

create function pg_temp.delivery(mail_message_id text)
returns table (problem public.mail_delivery_problem, note text)
language sql
security definer
as $$
	select delivery_problem, delivery_note from public.mail_messages where message_id = mail_message_id;
$$;

-- The notifications a test person got with this title.
create function pg_temp.notified(handle text, notification_title text)
returns bigint
language sql
security definer
as $$
	select count(*)
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title = notification_title;
$$;

-- A mail that came in to a mailbox, and DAC's answer to it in the same conversation, sent with its own Message-ID.
create function pg_temp.receive_and_answer(letter text, received_id text, answer_id text, contact text)
returns void
language plpgsql
security definer
as $$
begin
	insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
	values ('in', pg_temp.mailbox_id(letter), received_id, contact, 'pgtap-rd-' || letter || '@dutchanimecommunity.nl', 'Vraag', 'Hoi');

	insert into public.mail_messages (direction, mailbox_id, conversation_id, message_id, from_address, to_address, subject, body, sent_at)
	select 'out', mail.mailbox_id, mail.conversation_id, answer_id, mail.to_address, contact, 'Re: Vraag', 'Hallo', now()
	from public.mail_messages as mail
	where mail.message_id = received_id;
end;
$$;

select pg_temp.receive_and_answer('a', '<in-a@pgtap.invalid>', '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid');
select pg_temp.receive_and_answer('b', '<in-b@pgtap.invalid>', '<answer-b@dutchanimecommunity.nl>', 'ander@pgtap.invalid');


-- ---------------------------------------------------------------------------------------------------
-- 1. A report about an answer
-- ---------------------------------------------------------------------------------------------------

select is(
	public.report_mail_delivery(pg_temp.mailbox_id('a'), '<answer-a@dutchanimecommunity.nl>', 'Iemand@pgtap.invalid ', 'delayed', ' 421 4.7.0 Try again later '),
	true,
	'a report about an answer of the mailbox is taken'
);

select results_eq(
	$$ select * from pg_temp.delivery('<answer-a@dutchanimecommunity.nl>') $$,
	$$ values ('delayed'::public.mail_delivery_problem, '421 4.7.0 Try again later') $$,
	'the answer shows it was delayed, with what the server said'
);

select is(
	pg_temp.notified('rd_holder', 'Antwoord vertraagd aan iemand@pgtap.invalid'),
	1::bigint,
	'whoever holds the mailbox hears about it'
);

select is(
	(select href from public.notifications where title = 'Antwoord vertraagd aan iemand@pgtap.invalid'),
	'/dashboard/berichten/mail/?id=' || (select conversation_id from public.mail_messages where message_id = '<answer-a@dutchanimecommunity.nl>'),
	'the notification leads to the conversation'
);

select is(
	(select body from public.notifications where title = 'Antwoord vertraagd aan iemand@pgtap.invalid'),
	'Re: Vraag',
	'the notification names the answer''s subject, not what the report says'
);

do $$
begin
	perform public.report_mail_delivery(pg_temp.mailbox_id('a'), '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid', 'delayed', '421 4.7.0 Try again later');
end;
$$;

select is(
	pg_temp.notified('rd_holder', 'Antwoord vertraagd aan iemand@pgtap.invalid'),
	1::bigint,
	'the same report read twice tells nobody again'
);

do $$
begin
	perform public.report_mail_delivery(pg_temp.mailbox_id('a'), '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid', 'failed', '550 5.1.1 User unknown');
end;
$$;

select results_eq(
	$$ select * from pg_temp.delivery('<answer-a@dutchanimecommunity.nl>') $$,
	$$ values ('failed'::public.mail_delivery_problem, '550 5.1.1 User unknown') $$,
	'a failure after a delay marks the answer failed, with the new reason'
);

select is(
	pg_temp.notified('rd_holder', 'Antwoord niet bezorgd aan iemand@pgtap.invalid'),
	1::bigint,
	'and whoever holds the mailbox hears that it was not delivered'
);

do $$
begin
	perform public.report_mail_delivery(pg_temp.mailbox_id('a'), '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid', 'delayed', '421 later');
end;
$$;

select results_eq(
	$$ select * from pg_temp.delivery('<answer-a@dutchanimecommunity.nl>') $$,
	$$ values ('failed'::public.mail_delivery_problem, '550 5.1.1 User unknown') $$,
	'a failure is final: a delay reported after it changes nothing'
);

select is(
	public.report_mail_delivery(pg_temp.mailbox_id('b'), '<answer-b@dutchanimecommunity.nl>', 'ander@pgtap.invalid', 'failed', '   '),
	true,
	'a report about an answer of another mailbox is taken there'
);

select results_eq(
	$$ select * from pg_temp.delivery('<answer-b@dutchanimecommunity.nl>') $$,
	$$ values ('failed'::public.mail_delivery_problem, null::text) $$,
	'a reason of only spaces is stored as none'
);

select is(
	pg_temp.notified('rd_developer', 'Antwoord niet bezorgd aan ander@pgtap.invalid'),
	1::bigint,
	'a mailbox nobody holds tells the web developers'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. A report about no answer of the mailbox
-- ---------------------------------------------------------------------------------------------------

select is(
	public.report_mail_delivery(pg_temp.mailbox_id('a'), '<unknown@pgtap.invalid>', 'iemand@pgtap.invalid', 'failed', 'no'),
	false,
	'a report about a mail the dashboard does not know is not taken'
);

select is(
	public.report_mail_delivery(pg_temp.mailbox_id('a'), '<in-a@pgtap.invalid>', 'iemand@pgtap.invalid', 'failed', 'no'),
	false,
	'a report that names a mail that came in is not taken'
);

select is(
	public.report_mail_delivery(pg_temp.mailbox_id('b'), '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid', 'failed', 'no'),
	false,
	'a report about an answer of another mailbox is not taken in this one'
);

select is(
	public.report_mail_delivery(pg_temp.mailbox_id('b'), '<answer-b@dutchanimecommunity.nl>', 'iemand-anders@pgtap.invalid', 'delayed', 'Stuur het naar een ander adres'),
	false,
	'a report that names another recipient than the answer went to is not taken'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. A new mail tells the same people as before
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.notified('rd_holder', 'Nieuwe mail van iemand@pgtap.invalid') + pg_temp.notified('rd_developer', 'Nieuwe mail van ander@pgtap.invalid'),
	2::bigint,
	'a mail that came in tells whoever holds its mailbox, or the web developers when nobody does'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. Who sees it, and who reports
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rd_holder');

select results_eq(
	$$ select delivery_problem from public.mail_messages where message_id = '<answer-a@dutchanimecommunity.nl>' $$,
	$$ values ('failed'::public.mail_delivery_problem) $$,
	'whoever holds the mailbox sees how its answer was delivered'
);

select throws_ok(
	format($$ select public.report_mail_delivery(%s, '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid', 'failed', 'no') $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'a member cannot report a delivery'
);

select pg_temp.as_mail_sync();

select lives_ok(
	format($$ select public.report_mail_delivery(%s, '<answer-a@dutchanimecommunity.nl>', 'iemand@pgtap.invalid', 'failed', 'no') $$, pg_temp.mailbox_id('a')),
	'mail-sync reports a delivery'
);

select pg_temp.sign_out();

select * from finish();

rollback;
