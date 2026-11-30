-- pgTAP tests for Berichten (migration create_messages): anyone can send a form but nobody except the Oyabun reads it;
-- the honeypot and the limits; only the Oyabun reads, answers, marks handled and archives; who writes which columns
-- (the browser never writes mail itself, mail-sync with the secret key does); the topic from the subject; the
-- attachments and their bucket. Everything runs in one transaction that is rolled back at the end; it makes
-- its own people and counts only its own rows.

begin;

select plan(43);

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
-- 2. Members without Berichten
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_head_yakuza');

select lives_ok(
	$$ select public.submit_form_message('cons', 'Name Surname', 'cons@pgtap.invalid', 'Een onderwerp', 'Een stand?', '/partners/') $$,
	'a signed-in member sends a form too'
);

select is((select count(*) from public.form_messages), 0::bigint, 'the hoofd yakuza reads no forms');
select is((select count(*) from public.mail_messages), 0::bigint, 'the hoofd yakuza reads no mail');
select is((select count(*) from public.mail_attachments), 0::bigint, 'the hoofd yakuza reads no attachments');

update public.form_messages set handled_at = now() where id = pg_temp.form_id('help@pgtap.invalid');
select pg_temp.sign_out();
select ok(
	(select handled_at is null from public.form_messages where email = 'help@pgtap.invalid'),
	'the hoofd yakuza cannot mark a form handled'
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
	(select handled_at is not null from public.form_messages where id = pg_temp.form_id('help@pgtap.invalid')),
	'answering marks the form handled'
);

select lives_ok(
	format($$ update public.form_messages set handled_at = null where id = %s $$, pg_temp.form_id('help@pgtap.invalid')),
	'the Oyabun puts a form back to open'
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

-- mail-sync stores new mail with the secret key.
set local role service_role;

insert into public.mail_messages (direction, message_id, imap_uid, from_address, from_name, to_address, subject, body)
values
	('in', '<pgtap-1@test.invalid>', 900001, 'facturen@pgtap.invalid', 'Jaarbeurs Utrecht', 'contact@dutchanimecommunity.nl', 'Bevestiging standhuur F12', 'De factuur.'),
	('in', '<pgtap-2@test.invalid>', 900002, 'cons@pgtap.invalid', null, 'contact@dutchanimecommunity.nl', 'Re: [Cons] Jullie aanmelding', 'Welkom terug!');

insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, storage_path)
select id, 'factuur.pdf', 'application/pdf', 1000, 'pgtap/factuur.pdf'
from public.mail_messages where message_id = '<pgtap-1@test.invalid>';

select throws_ok(
	$$ update public.mail_messages set body = 'anders' where message_id = '<pgtap-1@test.invalid>' $$,
	'42501',
	null,
	'mail-sync never changes a mail that came in'
);

reset role;

select results_eq(
	$$ select coalesce(topic::text, '-') from public.mail_messages where message_id in ('<pgtap-1@test.invalid>', '<pgtap-2@test.invalid>') order by imap_uid $$,
	$$ values ('-'), ('cons') $$,
	'the topic comes from the [Topic] in the subject'
);

select pg_temp.sign_in('ms_oyabun');

select is(
	(select count(*) from public.mail_attachments where storage_path = 'pgtap/factuur.pdf'),
	1::bigint,
	'the Oyabun reads the attachments'
);

select ok(
	public.reply_to_message(null, (select id from public.mail_messages where message_id = '<pgtap-2@test.invalid>'), 'Tot dan!') is not null,
	'the Oyabun answers a mail'
);

select results_eq(
	$$ select to_address, subject, in_reply_to from public.mail_messages where in_reply_to = '<pgtap-2@test.invalid>' $$,
	$$ values ('cons@pgtap.invalid', 'Re: [Cons] Jullie aanmelding', '<pgtap-2@test.invalid>') $$,
	'the answer goes to the sender, in the same thread, with "Re:" once'
);

select ok(
	(select read_at is not null from public.mail_messages where message_id = '<pgtap-2@test.invalid>'),
	'answering marks the mail read'
);

update public.mail_messages set archived_at = now() where message_id = '<pgtap-1@test.invalid>';
select ok(
	(select archived_at is not null from public.mail_messages where message_id = '<pgtap-1@test.invalid>'),
	'the Oyabun archives a mail'
);

select throws_ok(
	$$ update public.mail_messages set to_address = 'iemand@example.nl' where in_reply_to = '<pgtap-2@test.invalid>' $$,
	'42501',
	null,
	'the Oyabun cannot change where an answer goes'
);

select throws_ok(
	$$ delete from public.mail_messages where message_id = '<pgtap-1@test.invalid>' $$,
	'42501',
	null,
	'mail is never removed from the browser'
);

-- The answer waits for SMTP; mail-sync marks it sent.
select pg_temp.sign_out();
set local role service_role;
select lives_ok(
	$$ update public.mail_messages set sent_at = now(), message_id = '<pgtap-answer@dutchanimecommunity.nl>' where in_reply_to = '<pgtap-2@test.invalid>' $$,
	'mail-sync marks an answer sent'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- 5. The bucket mail
-- ---------------------------------------------------------------------------------------------------

insert into storage.objects (bucket_id, name) values ('mail', 'pgtap/factuur.pdf');

select pg_temp.sign_in('ms_oyabun');
select is(
	(select count(*) from storage.objects where bucket_id = 'mail' and name = 'pgtap/factuur.pdf'),
	1::bigint,
	'the Oyabun reads the files of the mail'
);

select pg_temp.sign_in('ms_head_yakuza');
select is(
	(select count(*) from storage.objects where bucket_id = 'mail' and name = 'pgtap/factuur.pdf'),
	0::bigint,
	'the hoofd yakuza does not'
);

select pg_temp.sign_in('ms_oyabun');
select throws_ok(
	$$ insert into storage.objects (bucket_id, name) values ('mail', 'pgtap/eigen.pdf') $$,
	'42501',
	null,
	'nobody uploads into the mail from the browser'
);

select pg_temp.sign_out();

select * from finish();

rollback;
