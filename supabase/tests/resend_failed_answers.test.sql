-- pgTAP tests for sending a refused answer again (migration resend_failed_answers): that resend_answer() clears the
-- error of an answer the mail server refused, so mail-sync sends it again, and keeps its Message-ID; that a holder of
-- the mailbox, a web developer and, for an answer to a form, the Oyabun may do it, and nobody else; and that it refuses
-- an answer that waits or went out, a mail that came in, and anyone without an account. Everything runs in one
-- transaction that is rolled back at the end; it makes its own people, mailboxes, mail and form.

begin;

select plan(19);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('eb000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-resend-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7950000000000000' || person.number,
	('eb000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'rs_holder', 'yakuza'),
		(2, 'rs_other_holder', 'yakuza'),
		(3, 'rs_developer', 'member'),
		(4, 'rs_oyabun', 'oyabun'),
		(5, 'rs_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'rs_developer';

-- rs_holder holds mailbox a, rs_other_holder mailbox b. Nobody holds contact@, the mailbox a form's answer goes out
-- from.
insert into public.mailboxes (address)
values
	('pgtap-rs-a@dutchanimecommunity.nl'),
	('pgtap-rs-b@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
join public.members as member
	on (mailbox.address = 'pgtap-rs-a@dutchanimecommunity.nl' and member.discord_handle = 'rs_holder')
	or (mailbox.address = 'pgtap-rs-b@dutchanimecommunity.nl' and member.discord_handle = 'rs_other_holder');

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

-- Someone without an account: the anon role, no claims.
create function pg_temp.as_anon()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
	set local role anon;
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

-- The lookups below read as the owner, whoever is signed in. A mail goes by its text, unique in this file.
create function pg_temp.mail_id(mail_body text)
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where body = mail_body;
$$;

create function pg_temp.send_error(mail_body text)
returns text
language sql
security definer
as $$
	select send_error from public.mail_messages where body = mail_body;
$$;

-- Stores a mail that came in to mailbox a, the way mail-sync does, so the holder has a conversation to answer.
create function pg_temp.receive(mail_message_id text, mail_body text)
returns void
language plpgsql
as $$
begin
	perform pg_temp.as_mail_sync();
	insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
	select 'in', id, mail_message_id, 'klant@pgtap.invalid', address, 'Een vraag', mail_body
	from public.mailboxes
	where address = 'pgtap-rs-a@dutchanimecommunity.nl';
	perform pg_temp.sign_out();
end;
$$;

-- What mail-sync does when the mail server refuses an answer: the answer got its Message-ID just before it was sent,
-- then the error.
create function pg_temp.refuse(mail_body text)
returns void
language sql
security definer
as $$
	update public.mail_messages
	set message_id = '<' || id || '@pgtap.invalid>', send_error = '550 Mailbox unavailable'
	where body = mail_body;
$$;

-- What mail-sync does when the mail server takes an answer.
create function pg_temp.send(mail_body text)
returns void
language sql
security definer
as $$
	update public.mail_messages
	set message_id = '<' || id || '@pgtap.invalid>', sent_at = now()
	where body = mail_body;
$$;

-- The holder answers a mail in mailbox a five times, and the Oyabun answers a form. All but the waiting and the sent
-- one are refused.
select pg_temp.receive('<rs-1@pgtap.invalid>', 'Hoi, een vraag');

select pg_temp.sign_in('rs_holder');
select public.reply_to_message(null, (select conversation_id from public.mail_messages where message_id = '<rs-1@pgtap.invalid>'), body)
from unnest(array['Antwoord van de houder', 'Antwoord voor de web developer', 'Antwoord voor een ander', 'Antwoord dat wacht', 'Antwoord dat ging'])
	as answer (body);
select pg_temp.sign_out();

select public.submit_form_message('contact', 'Name Surname', 'formulier-rs@pgtap.invalid', 'Een onderwerp', 'Een vraag.', '/contact/');

select pg_temp.sign_in('rs_oyabun');
select public.reply_to_message(
	(select id from public.form_messages where email = 'formulier-rs@pgtap.invalid'),
	null,
	'Antwoord op het formulier'
);
select pg_temp.sign_out();

select pg_temp.refuse('Antwoord van de houder');
select pg_temp.refuse('Antwoord voor de web developer');
select pg_temp.refuse('Antwoord voor een ander');
select pg_temp.refuse('Antwoord op het formulier');
select pg_temp.send('Antwoord dat ging');


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may send a refused answer again (11)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rs_holder');
select lives_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord van de houder')),
	'a holder of the mailbox sends a refused answer again'
);
select is(pg_temp.send_error('Antwoord van de houder'), null, 'its error is gone, so mail-sync sends it within a minute');
select results_eq(
	$$ select message_id, sent_at from public.mail_messages where body = 'Antwoord van de houder' $$,
	format($$ values ('<%s@pgtap.invalid>', null::timestamptz) $$, pg_temp.mail_id('Antwoord van de houder')),
	'it keeps the Message-ID it got before it was refused and waits again, so the same mail goes out'
);

select pg_temp.sign_in('rs_developer');
select lives_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord voor de web developer')),
	'a web developer sends any refused answer again, also in a mailbox they do not hold'
);
select is(pg_temp.send_error('Antwoord voor de web developer'), null, 'and its error is gone');

select pg_temp.sign_in('rs_oyabun');
select lives_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord op het formulier')),
	'the Oyabun sends a refused answer to a form again, without holding contact@'
);
select is(pg_temp.send_error('Antwoord op het formulier'), null, 'and its error is gone');
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord voor een ander')),
	'42501',
	null,
	'but not an answer in a mailbox they do not hold'
);

select pg_temp.sign_in('rs_other_holder');
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord voor een ander')),
	'42501',
	null,
	'a yakuza who holds another mailbox does not send it again'
);

select pg_temp.sign_in('rs_member');
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord voor een ander')),
	'42501',
	null,
	'nor does a member without Berichten'
);
select pg_temp.sign_out();
select is(pg_temp.send_error('Antwoord voor een ander'), '550 Mailbox unavailable', 'so a refused answer keeps its error');


-- ---------------------------------------------------------------------------------------------------
-- 2. Only a refused answer (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rs_holder');
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord dat wacht')),
	'22023',
	null,
	'an answer that still waits for mail-sync is not sent again'
);
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord dat ging')),
	'22023',
	null,
	'nor one that went out'
);
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord van de houder')),
	'22023',
	null,
	'nor one already sent again'
);
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Hoi, een vraag')),
	'P0002',
	null,
	'a mail that came in is no answer'
);
select throws_ok(
	$$ select public.resend_answer(-1) $$,
	'P0002',
	null,
	'and an answer that does not exist is not found'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 3. Not without an account, and not by mail-sync (3)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord voor een ander')),
	'42501',
	null,
	'anon may not call it'
);

select pg_temp.as_mail_sync();
select throws_ok(
	format($$ select public.resend_answer(%s) $$, pg_temp.mail_id('Antwoord voor een ander')),
	'42501',
	null,
	'mail-sync does not call it: it only sends what waits'
);
select pg_temp.sign_out();

select is(pg_temp.send_error('Antwoord voor een ander'), '550 Mailbox unavailable', 'and the refused answer still has its error');

select * from finish();

rollback;
