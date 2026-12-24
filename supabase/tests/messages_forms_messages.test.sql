-- pgTAP tests for the forms of Berichten (migration create_messages): anyone can send a form but nobody except the
-- Oyabun reads it; the honeypot and the limits; only the Oyabun answers a form, marks it read or unread and archives it;
-- the browser never writes mail itself; the topic of a mail from its subject. Who reads and answers mail goes with the
-- mailboxes (mailboxes_and_conversations.test.sql). Everything runs in one transaction that is rolled back at the end;
-- it makes its own people and counts only its own rows.

begin;

select plan(34);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e6000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-messages-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7600000000000000' || person.number,
	('e6000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ms_member', 'member'),
		(2, 'ms_head_yakuza', 'head_yakuza'),
		(3, 'ms_oyabun', 'oyabun')
) as person (number, handle, rank);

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

-- The forms these tests sent (their e-mail ends in .invalid), counted as the owner whoever is signed in.
create function pg_temp.test_forms()
returns bigint
language sql
security definer
as $$
	select count(*) from public.form_messages where email like '%@pgtap.invalid';
$$;

create function pg_temp.form_id(sender text)
returns bigint
language sql
security definer
as $$
	select id from public.form_messages where email = sender;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Sending a form, without an account
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select lives_ok(
	$$ select public.submit_form_message('help_mee', '  Name Surname ', 'Help@PGTAP.invalid', 'Een onderwerp', 'Ik wil helpen op de stand.', '/contact/') $$,
	'anon sends a form'
);

select throws_ok(
	$$ select * from public.form_messages $$,
	'42501',
	null,
	'anon cannot read forms'
);

select throws_ok(
	$$ insert into public.form_messages (topic, page, name, email, message) values ('contact', '/contact/', 'X', 'x@pgtap.invalid', 'x') $$,
	'42501',
	null,
	'anon cannot write a form past the function'
);

select lives_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'bot@pgtap.invalid', 'Een onderwerp', 'Buy now', '/contact/', website => 'https://spam.example') $$,
	'a filled-in honeypot gets the same answer as a person'
);

select throws_ok(
	$$ select public.submit_form_message('contact', '   ', 'a@pgtap.invalid', 'Een onderwerp', 'Hoi', '/contact/') $$,
	'22023',
	null,
	'an empty name is refused'
);

select throws_ok(
	format($$ select public.submit_form_message('contact', %L, 'a@pgtap.invalid', 'Een onderwerp', 'Hoi', '/contact/') $$, repeat('a', 101)),
	'22023',
	null,
	'a name over 100 characters is refused'
);

select throws_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'geen-adres', 'Een onderwerp', 'Hoi', '/contact/') $$,
	'22023',
	null,
	'something that is not an e-mail address is refused'
);

select throws_ok(
	format($$ select public.submit_form_message('contact', 'Name Surname', 'a@pgtap.invalid', 'Een onderwerp', %L, '/contact/') $$, repeat('a', 5001)),
	'22023',
	null,
	'a message over 5000 characters is refused'
);

select throws_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'a@pgtap.invalid', 'Een onderwerp', 'Hoi', 'https://elders.example/') $$,
	'22023',
	null,
	'a page outside the site is refused'
);

select throws_ok(
	$$ select public.submit_form_message('nieuwsbrief', 'Name Surname', 'a@pgtap.invalid', 'Een onderwerp', 'Hoi', '/contact/') $$,
	'22P02',
	null,
	'only the fixed topics exist'
);

select throws_ok(
	$$ select public.reply_to_message(1, null, 'Hoi') $$,
	'42501',
	null,
	'anon cannot answer'
);

select pg_temp.sign_out();

select is(pg_temp.test_forms(), 1::bigint, 'only the real form was stored: not the honeypot, not the refused ones');

select is(
	(select name || ' ' || email from public.form_messages where email = 'help@pgtap.invalid'),
	'Name Surname help@pgtap.invalid',
	'the name is trimmed and the address lower case'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Members other than the Oyabun, also with Berichten
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_head_yakuza');

select lives_ok(
	$$ select public.submit_form_message('cons', 'Name Surname', 'cons@pgtap.invalid', 'Een onderwerp', 'Een stand?', '/partners/') $$,
	'a signed-in member sends a form too'
);

select is((select count(*) from public.form_messages), 0::bigint, 'the hoofd yakuza reads no forms');
select is((select count(*) from public.mail_messages), 0::bigint, 'the hoofd yakuza reads no mail');
select is((select count(*) from public.mail_attachments), 0::bigint, 'the hoofd yakuza reads no attachments');

update public.form_messages set read_at = now(), archived_at = now() where id = pg_temp.form_id('help@pgtap.invalid');
select pg_temp.sign_out();
select ok(
	(select read_at is null and archived_at is null from public.form_messages where email = 'help@pgtap.invalid'),
	'the hoofd yakuza cannot mark a form read or archive it'
);

select pg_temp.sign_in('ms_head_yakuza');
select throws_ok(
	format($$ select public.reply_to_message(%s, null, 'Hoi') $$, pg_temp.form_id('help@pgtap.invalid')),
	'42501',
	null,
	'the hoofd yakuza cannot answer'
);

select pg_temp.sign_in('ms_member');
select is((select count(*) from public.form_messages), 0::bigint, 'a member reads no forms');


-- ---------------------------------------------------------------------------------------------------
-- 3. The Oyabun: reading and answering forms
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_oyabun');

select is(
	(select count(*) from public.form_messages where email like '%@pgtap.invalid'),
	2::bigint,
	'the Oyabun reads the forms'
);

select throws_ok(
	format($$ update public.form_messages set message = 'anders' where id = %s $$, pg_temp.form_id('help@pgtap.invalid')),
	'42501',
	null,
	'nobody changes what someone sent'
);

select ok(
	public.reply_to_message(pg_temp.form_id('help@pgtap.invalid'), null, '  Hoi, wat leuk!  ') is not null,
	'the Oyabun answers a form'
);

select results_eq(
	format($$ select direction::text, from_address, to_address, subject, body, topic::text, sent_at is null from public.mail_messages where form_message_id = %s $$, pg_temp.form_id('help@pgtap.invalid')),
	$$ values ('out', 'contact@dutchanimecommunity.nl', 'help@pgtap.invalid', '[Help mee] Je bericht aan Dutch Anime Community', 'Hoi, wat leuk!', 'help_mee', true) $$,
	'the answer goes from contact@ to the sender, with the topic in the subject, and waits for SMTP'
);

select ok(
	(select read_at is not null from public.form_messages where id = pg_temp.form_id('help@pgtap.invalid')),
	'answering marks the form read'
);

select lives_ok(
	format($$ update public.form_messages set read_at = null where id = %s $$, pg_temp.form_id('help@pgtap.invalid')),
	'the Oyabun marks a form unread'
);

select lives_ok(
	format($$ update public.form_messages set archived_at = now() where id = %s $$, pg_temp.form_id('help@pgtap.invalid')),
	'the Oyabun puts a form in the archive'
);

select ok(
	(select read_at is null and archived_at is not null from public.form_messages where id = pg_temp.form_id('help@pgtap.invalid')),
	'and both stay as the Oyabun set them'
);

select throws_ok(
	$$ select public.reply_to_message(null, null, 'Hoi') $$,
	'22023',
	null,
	'an answer needs a form or a mail'
);

select throws_ok(
	format($$ select public.reply_to_message(%s, null, '   ') $$, pg_temp.form_id('help@pgtap.invalid')),
	'22023',
	null,
	'an empty answer is refused'
);

select throws_ok(
	$$ insert into public.mail_messages (direction, from_address, to_address, subject) values ('out', 'contact@dutchanimecommunity.nl', 'iemand@example.nl', 'Hoi') $$,
	'42501',
	null,
	'not even the Oyabun writes a mail straight from the browser'
);

delete from public.form_messages where id = pg_temp.form_id('cons@pgtap.invalid');
select pg_temp.sign_out();
select is(pg_temp.test_forms(), 1::bigint, 'the Oyabun removes a form');


-- ---------------------------------------------------------------------------------------------------
-- 4. Mail
-- ---------------------------------------------------------------------------------------------------

-- mail-sync stores new mail with the secret key, in the mailbox it came to. Who reads it is tested with the
-- mailboxes (mailboxes_and_conversations.test.sql).
set local role service_role;

insert into public.mail_messages (direction, mailbox_id, message_id, imap_uid, from_address, from_name, to_address, subject, body)
select 'in', mailbox.id, mail.message_id, mail.imap_uid, mail.from_address, mail.from_name, mailbox.address, mail.subject, mail.body
from public.mailboxes as mailbox
cross join (
	values
		('<pgtap-1@test.invalid>', 900001, 'facturen@pgtap.invalid', 'Jaarbeurs Utrecht', 'Bevestiging standhuur F12', 'De factuur.'),
		('<pgtap-2@test.invalid>', 900002, 'cons@pgtap.invalid', null, 'Re: [Cons] Jullie aanmelding', 'Welkom terug!')
) as mail (message_id, imap_uid, from_address, from_name, subject, body)
where mailbox.address = 'contact@dutchanimecommunity.nl';

reset role;

select results_eq(
	$$ select coalesce(topic::text, '-') from public.mail_messages where message_id in ('<pgtap-1@test.invalid>', '<pgtap-2@test.invalid>') order by imap_uid $$,
	$$ values ('-'), ('cons') $$,
	'the topic comes from the [Topic] in the subject'
);

select pg_temp.sign_in('ms_oyabun');
select is(
	(select count(*) from public.mail_messages where direction = 'in'),
	0::bigint,
	'Berichten alone gives the Oyabun no mail: that takes a mailbox'
);

select pg_temp.sign_out();

select * from finish();

rollback;
