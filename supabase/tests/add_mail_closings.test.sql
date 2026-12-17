-- pgTAP tests for the closings of answers (migration add_mail_closings): that there is one closing for everyone, which
-- everyone who answers reads and only a web developer changes; that a member who answers writes and reads only their
-- own; that list_own_mail_closing_members() is for the web developers alone, and list_mailbox_holders() for them and the
-- Oyabun ("Bekijk als"); that list_answer_writers() names only who wrote
-- an answer the caller may read; that reply_to_message() stores the closing of an answer; and that removing a site
-- account removes the member's own closing. Everything runs in one transaction that is rolled back at the end; it makes
-- its own people, mailboxes and mail.

begin;

select plan(35);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ec000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-closing-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

insert into public.members (discord_id, auth_user_id, discord_name, display_name, discord_handle, rank)
select '7960000000000000' || person.number,
	('ec000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.display_name,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'mc_holder', 'Holder Name', 'yakuza'),
		(2, 'mc_other_holder', null, 'yakuza'),
		(3, 'mc_developer', null, 'member'),
		(4, 'mc_oyabun', null, 'oyabun'),
		(5, 'mc_member', null, 'member'),
		(6, 'mc_yakuza', null, 'yakuza')
) as person (number, handle, display_name, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'mc_developer';

-- mc_holder holds mailbox a, mc_other_holder mailbox b. mc_yakuza may hold a mailbox but holds none, so answers
-- nothing.
insert into public.mailboxes (address)
values
	('pgtap-mc-a@dutchanimecommunity.nl'),
	('pgtap-mc-b@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
join public.members as member
	on (mailbox.address = 'pgtap-mc-a@dutchanimecommunity.nl' and member.discord_handle = 'mc_holder')
	or (mailbox.address = 'pgtap-mc-b@dutchanimecommunity.nl' and member.discord_handle = 'mc_other_holder');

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

-- The lookups below read as the owner, whoever is signed in.
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.everyone_closing()
returns text
language sql
security definer
as $$
	select body from public.mail_closings where member_id is null;
$$;

create function pg_temp.own_closing(handle text)
returns text
language sql
security definer
as $$
	select closing.body
	from public.mail_closings as closing
	join public.members as member on member.id = closing.member_id
	where member.discord_handle = handle;
$$;

-- The closing stored with an answer, which goes by its text, unique in this file.
create function pg_temp.answer_closing(mail_body text)
returns text
language sql
security definer
as $$
	select closing from public.mail_messages where body = mail_body;
$$;

-- Stores a mail that came in, the way mail-sync does (the secret key, as service_role), so a holder has a conversation
-- to answer.
create function pg_temp.receive(mailbox_address text, mail_message_id text)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
	set local role service_role;
	insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
	select 'in', id, mail_message_id, 'klant@pgtap.invalid', address, 'Een vraag', 'Hoi, een vraag'
	from public.mailboxes
	where address = mailbox_address;
	perform pg_temp.sign_out();
end;
$$;

create function pg_temp.conversation_id(mail_message_id text)
returns bigint
language sql
security definer
as $$
	select conversation_id from public.mail_messages where message_id = mail_message_id;
$$;

select pg_temp.receive('pgtap-mc-a@dutchanimecommunity.nl', '<mc-a@pgtap.invalid>');
select pg_temp.receive('pgtap-mc-b@dutchanimecommunity.nl', '<mc-b@pgtap.invalid>');
select public.submit_form_message('contact', 'Name Surname', 'formulier-mc@pgtap.invalid', 'Een onderwerp', 'Een vraag.', '/contact/');


-- ---------------------------------------------------------------------------------------------------
-- 1. The closing for everyone (10)
-- ---------------------------------------------------------------------------------------------------

select is(
	(select count(*)::int from public.mail_closings where member_id is null),
	1,
	'the migration makes the one closing for everyone'
);
select matches(pg_temp.everyone_closing(), '\{name\}', 'with the name of who answers as {name}');
select throws_ok(
	$$ insert into public.mail_closings (body) values ('<p>Nog een</p>') $$,
	'23505',
	null,
	'a second closing for everyone is refused'
);

select pg_temp.sign_in('mc_holder');
select is(pg_temp.everyone_closing(), (select body from public.mail_closings where member_id is null), 'a holder of a mailbox reads it');

select pg_temp.sign_in('mc_oyabun');
select isnt((select body from public.mail_closings where member_id is null), null, 'the Oyabun reads it, for the answers to forms');
update public.mail_closings set body = '<p>Van de Oyabun</p>' where member_id is null;
select isnt(pg_temp.everyone_closing(), '<p>Van de Oyabun</p>', 'but does not change it without being a web developer');

select pg_temp.sign_in('mc_developer');
update public.mail_closings set body = '<p>Tot ziens,<br>{name}</p>' where member_id is null;
select is(pg_temp.everyone_closing(), '<p>Tot ziens,<br>{name}</p>', 'a web developer changes it');
select throws_ok(
	$$ update public.mail_closings set is_used = false where member_id is null $$,
	'23514',
	null,
	'the closing for everyone is always used'
);

select pg_temp.sign_in('mc_member');
select is_empty($$ select 1 from public.mail_closings $$, 'a member without Berichten reads no closing');

select pg_temp.sign_in('mc_yakuza');
select is_empty($$ select 1 from public.mail_closings $$, 'nor does someone who may hold a mailbox but holds none');


-- ---------------------------------------------------------------------------------------------------
-- 2. A member's own closing (8)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mc_holder');
select lives_ok(
	format($$ insert into public.mail_closings (member_id, body) values (%s, '<p>Liefs,<br>{name}</p>') $$, pg_temp.member_id('mc_holder')),
	'a holder writes their own closing'
);
select results_eq(
	$$ select body, is_used from public.mail_closings where member_id is not null $$,
	$$ values ('<p>Liefs,<br>{name}</p>', true) $$,
	'reads it back, used for their answers'
);
update public.mail_closings set is_used = false where member_id = pg_temp.member_id('mc_holder');
select is(
	(select is_used from public.mail_closings where member_id = pg_temp.member_id('mc_holder')),
	false,
	'and switches back to DAC''s, keeping their own'
);
select throws_ok(
	format($$ update public.mail_closings set member_id = %s where member_id = %s $$, pg_temp.member_id('mc_other_holder'), pg_temp.member_id('mc_holder')),
	'42501',
	null,
	'a closing never changes hands'
);
select throws_ok(
	format($$ insert into public.mail_closings (member_id, body) values (%s, '<p>Namens een ander</p>') $$, pg_temp.member_id('mc_other_holder')),
	'42501',
	null,
	'nobody writes a closing for someone else'
);

select pg_temp.sign_in('mc_other_holder');
select is_empty(
	format($$ select 1 from public.mail_closings where member_id = %s $$, pg_temp.member_id('mc_holder')),
	'another holder does not read it'
);
update public.mail_closings set body = '<p>Overschreven</p>' where member_id = pg_temp.member_id('mc_holder');
select is(pg_temp.own_closing('mc_holder'), '<p>Liefs,<br>{name}</p>', 'nor changes it');

select pg_temp.sign_in('mc_yakuza');
select throws_ok(
	format($$ insert into public.mail_closings (member_id, body) values (%s, '<p>Groet</p>') $$, pg_temp.member_id('mc_yakuza')),
	'42501',
	null,
	'someone who answers nothing writes no closing'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. Who uses their own, and whose name the preview shows (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mc_oyabun');
select lives_ok(
	format($$ insert into public.mail_closings (member_id, body) values (%s, '<p>Groet van de Oyabun</p>') $$, pg_temp.member_id('mc_oyabun')),
	'the Oyabun writes their own closing too'
);
select throws_ok($$ select * from public.list_own_mail_closing_members() $$, '42501', null, 'but does not list who uses their own');
select isnt_empty(
	format($$ select 1 from public.list_mailbox_holders() where id = %s $$, pg_temp.member_id('mc_holder')),
	'the Oyabun lists the members who may hold a mailbox, to see DAC''s closing with their name'
);

select pg_temp.sign_in('mc_holder');
select throws_ok($$ select * from public.list_mailbox_holders() $$, '42501', null, 'a holder does not');

select pg_temp.sign_in('mc_developer');
select results_eq(
	$$ select name from public.list_own_mail_closing_members() $$,
	$$ values ('Name Surname 4') $$,
	'a web developer lists the members whose answers get their own: not one switched back to DAC''s'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. The closing of an answer (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mc_holder');
select lives_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Antwoord met afsluiting', '<p>Liefs,<br>Holder Name</p>') $$,
		pg_temp.conversation_id('<mc-a@pgtap.invalid>')
	),
	'a holder answers with a closing'
);
select is(pg_temp.answer_closing('Antwoord met afsluiting'), '<p>Liefs,<br>Holder Name</p>', 'which is stored with the answer');
select public.reply_to_message(null, pg_temp.conversation_id('<mc-a@pgtap.invalid>'), 'Antwoord zonder afsluiting');
select is(pg_temp.answer_closing('Antwoord zonder afsluiting'), null, 'an answer without one stores none');
select public.reply_to_message(null, pg_temp.conversation_id('<mc-a@pgtap.invalid>'), 'Antwoord met lege afsluiting', '   ');
select is(pg_temp.answer_closing('Antwoord met lege afsluiting'), null, 'and an empty one is none');
select throws_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Antwoord met te lange afsluiting', %L) $$,
		pg_temp.conversation_id('<mc-a@pgtap.invalid>'),
		repeat('a', 2501)
	),
	'22023',
	null,
	'a closing over 2500 characters is refused'
);

select pg_temp.sign_in('mc_other_holder');
select public.reply_to_message(null, pg_temp.conversation_id('<mc-b@pgtap.invalid>'), 'Antwoord in mailbox b');

select pg_temp.sign_in('mc_oyabun');
select public.reply_to_message((select id from public.form_messages where email = 'formulier-mc@pgtap.invalid'), null, 'Antwoord op het formulier');


-- ---------------------------------------------------------------------------------------------------
-- 5. Who wrote an answer (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mc_developer');
select results_eq(
	format(
		$$ select id, name from public.list_answer_writers(array[%s, %s, %s]) order by id $$,
		pg_temp.member_id('mc_holder'),
		pg_temp.member_id('mc_other_holder'),
		pg_temp.member_id('mc_member')
	),
	format(
		$$ values (%s::bigint, 'Holder Name'), (%s::bigint, 'Name Surname 2') $$,
		pg_temp.member_id('mc_holder'),
		pg_temp.member_id('mc_other_holder')
	),
	'a web developer gets the names of who wrote answers, the display name first, and nobody who wrote none'
);

select pg_temp.sign_in('mc_other_holder');
select results_eq(
	format(
		$$ select id from public.list_answer_writers(array[%s, %s]) $$,
		pg_temp.member_id('mc_holder'),
		pg_temp.member_id('mc_other_holder')
	),
	format($$ values (%s::bigint) $$, pg_temp.member_id('mc_other_holder')),
	'a holder gets only who wrote in a mailbox they may use'
);

select pg_temp.sign_in('mc_oyabun');
select results_eq(
	format(
		$$ select id from public.list_answer_writers(array[%s, %s]) $$,
		pg_temp.member_id('mc_holder'),
		pg_temp.member_id('mc_oyabun')
	),
	format($$ values (%s::bigint) $$, pg_temp.member_id('mc_oyabun')),
	'the Oyabun gets who answered a form, not who wrote in a mailbox they do not hold'
);

select pg_temp.sign_in('mc_member');
select is_empty(
	format($$ select 1 from public.list_answer_writers(array[%s]) $$, pg_temp.member_id('mc_holder')),
	'a member without Berichten gets nobody'
);

select pg_temp.as_anon();
select throws_ok(
	format($$ select 1 from public.list_answer_writers(array[%s]) $$, pg_temp.member_id('mc_holder')),
	'42501',
	null,
	'anon may not call it'
);


-- ---------------------------------------------------------------------------------------------------
-- 6. Without an account (2)
-- ---------------------------------------------------------------------------------------------------

select throws_ok($$ select 1 from public.mail_closings $$, '42501', null, 'anon reads no closing');

select pg_temp.sign_in('mc_holder');
select public.delete_my_account();
select pg_temp.sign_out();
select is(pg_temp.own_closing('mc_holder'), null, 'a member who deletes their account loses their own closing');

select * from finish();

rollback;
