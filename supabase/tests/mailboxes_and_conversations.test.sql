-- pgTAP tests for the mailboxes and their conversations (migration create_mailboxes_and_conversations): who reads a
-- mailbox and its mail (the holder of rank yakuza or higher, every web developer; not a holder who dropped below
-- yakuza, not Berichten, not other members, not anon); that only a web developer gives a mailbox away, and only to a
-- yakuza or higher; how a mail that comes in finds its conversation, and who hears about it; that an answer goes out
-- from the conversation's mailbox in the same thread; the answers to forms; and who reads the files of a mail.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, mailboxes and mail.

begin;

select plan(64);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e7000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-mailboxes-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7700000000000000' || person.number,
	('e7000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'mb_holder', 'yakuza'),
		(2, 'mb_dropped', 'yakuza'),
		(3, 'mb_developer', 'member'),
		(4, 'mb_head_yakuza', 'head_yakuza'),
		(5, 'mb_oyabun', 'oyabun'),
		(6, 'mb_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'mb_developer';

-- Mailbox a is held by a yakuza, b by a yakuza who drops below it further on, c by nobody.
insert into public.mailboxes (address, member_id)
values
	('pgtap-a@dutchanimecommunity.nl', (select id from public.members where discord_handle = 'mb_holder')),
	('pgtap-b@dutchanimecommunity.nl', (select id from public.members where discord_handle = 'mb_dropped')),
	('pgtap-c@dutchanimecommunity.nl', null);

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

-- The lookups below read as the owner, whoever is signed in. A mailbox goes by the letter in its address.
create function pg_temp.mailbox_id(letter text)
returns bigint
language sql
security definer
as $$
	select id from public.mailboxes where address = 'pgtap-' || letter || '@dutchanimecommunity.nl';
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.mail_id(letter text, mail_message_id text)
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where mailbox_id = pg_temp.mailbox_id(letter) and message_id = mail_message_id;
$$;

create function pg_temp.conversation_id(letter text, mail_message_id text)
returns bigint
language sql
security definer
as $$
	select conversation_id from public.mail_messages where mailbox_id = pg_temp.mailbox_id(letter) and message_id = mail_message_id;
$$;

create function pg_temp.mail_count(letter text)
returns bigint
language sql
security definer
as $$
	select count(*) from public.mail_messages where mailbox_id = pg_temp.mailbox_id(letter);
$$;

-- Which test people got a notification about the mail with this subject, in alphabetical order.
create function pg_temp.notified(mail_subject text)
returns text
language sql
security definer
as $$
	select coalesce(string_agg(member.discord_handle, ', ' order by member.discord_handle), 'nobody')
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where notification.body = mail_subject and member.discord_handle like 'mb\_%';
$$;

-- Stores a mail that came in, the way mail-sync does: in a mailbox, with its In-Reply-To and References headers.
create function pg_temp.receive(letter text, mail_message_id text, sender text, mail_subject text, reply_to text default null, mail_references text[] default '{}')
returns void
language plpgsql
as $$
begin
	perform pg_temp.as_mail_sync();
	insert into public.mail_messages (direction, mailbox_id, message_id, from_address, from_name, to_address, subject, body, in_reply_to, reference_ids)
	values ('in', pg_temp.mailbox_id(letter), mail_message_id, sender, null, 'pgtap-' || letter || '@dutchanimecommunity.nl', mail_subject, 'Hoi', reply_to, mail_references);
	perform pg_temp.sign_out();
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. The mailboxes: who reads them, who gives them away
-- ---------------------------------------------------------------------------------------------------

select ok(
	exists (select 1 from public.mailboxes where address = 'contact@dutchanimecommunity.nl'),
	'contact@ is a mailbox'
);

select throws_ok(
	$$ insert into public.mailboxes (address) values ('iemand@example.nl') $$,
	'23514',
	null,
	'a mailbox is only an address of DAC'
);

select pg_temp.sign_in('mb_holder');
select results_eq(
	$$ select address from public.mailboxes $$,
	$$ values ('pgtap-a@dutchanimecommunity.nl') $$,
	'the holder reads their own mailbox, and no other'
);

select pg_temp.sign_in('mb_developer');
select is(
	(select count(*) from public.mailboxes where address like 'pgtap-%' or address = 'contact@dutchanimecommunity.nl'),
	4::bigint,
	'a web developer reads every mailbox'
);

select results_eq(
	format(
		$$ select id from public.list_mailbox_holders() where id in (%s, %s, %s, %s, %s, %s) order by id $$,
		pg_temp.member_id('mb_holder'), pg_temp.member_id('mb_dropped'), pg_temp.member_id('mb_developer'),
		pg_temp.member_id('mb_head_yakuza'), pg_temp.member_id('mb_oyabun'), pg_temp.member_id('mb_member')
	),
	format(
		$$ values (%s::bigint), (%s::bigint), (%s::bigint), (%s::bigint) $$,
		pg_temp.member_id('mb_holder'), pg_temp.member_id('mb_dropped'), pg_temp.member_id('mb_head_yakuza'), pg_temp.member_id('mb_oyabun')
	),
	'a web developer lists the members of rank yakuza or higher, to give a mailbox to'
);

select results_eq(
	format($$ select name from public.list_mailbox_holders() where id = %s $$, pg_temp.member_id('mb_holder')),
	$$ values ('Name Surname 1') $$,
	'with only their name'
);

select is(
	(select count(*) from public.members where discord_handle like 'mb\_%'),
	1::bigint,
	'but reads no member rows beyond their own without Leden'
);

select pg_temp.sign_in('mb_oyabun');
select is((select count(*) from public.mailboxes), 0::bigint, 'Berichten alone reads no mailbox');

select pg_temp.sign_in('mb_head_yakuza');
select is((select count(*) from public.mailboxes), 0::bigint, 'a yakuza without a mailbox reads none');

select throws_ok(
	$$ select * from public.list_mailbox_holders() $$,
	'42501',
	null,
	'only a web developer lists who may hold a mailbox'
);

select pg_temp.as_anon();
select throws_ok(
	$$ select * from public.mailboxes $$,
	'42501',
	null,
	'anon reads no mailbox'
);

select throws_ok(
	$$ select * from public.list_mailbox_holders() $$,
	'42501',
	null,
	'nor lists who may hold one'
);

select pg_temp.sign_in('mb_developer');

select lives_ok(
	format($$ update public.mailboxes set member_id = %s where id = %s $$, pg_temp.member_id('mb_head_yakuza'), pg_temp.mailbox_id('c')),
	'a web developer gives a mailbox to a hoofd yakuza'
);

select throws_ok(
	format($$ update public.mailboxes set member_id = %s where id = %s $$, pg_temp.member_id('mb_member'), pg_temp.mailbox_id('c')),
	'42501',
	null,
	'but not to a member below yakuza'
);

select lives_ok(
	format($$ update public.mailboxes set member_id = null where id = %s $$, pg_temp.mailbox_id('c')),
	'a web developer takes a mailbox away'
);

select throws_ok(
	format($$ update public.mailboxes set address = 'anders@dutchanimecommunity.nl' where id = %s $$, pg_temp.mailbox_id('c')),
	'42501',
	null,
	'nobody changes the address of a mailbox'
);

select pg_temp.sign_in('mb_oyabun');
update public.mailboxes set member_id = pg_temp.member_id('mb_oyabun') where id = pg_temp.mailbox_id('a');
select pg_temp.sign_in('mb_holder');
update public.mailboxes set member_id = pg_temp.member_id('mb_head_yakuza') where id = pg_temp.mailbox_id('a');
select pg_temp.sign_out();
select is(
	(select member_id from public.mailboxes where id = pg_temp.mailbox_id('a')),
	pg_temp.member_id('mb_holder'),
	'neither the Oyabun nor the holder gives a mailbox away'
);

select pg_temp.as_mail_sync();
select throws_ok(
	format($$ update public.mailboxes set member_id = null where id = %s $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'mail-sync does not change who holds a mailbox'
);

select lives_ok(
	format($$ update public.mailboxes set last_uid = 5, last_synced_at = now() where id = %s $$, pg_temp.mailbox_id('a')),
	'mail-sync keeps how far it fetched'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 2. A mail that comes in: its conversation and its notification
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_mail_sync();
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, from_name, to_address, subject, body)
values ('in', pg_temp.mailbox_id('a'), '<t1@pgtap.invalid>', 'klant@pgtap.invalid', 'Klant', 'pgtap-a@dutchanimecommunity.nl', 'Vraag over de stand', 'Hoi');
insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part)
values (pg_temp.mail_id('a', '<t1@pgtap.invalid>'), 'factuur.pdf', 'application/pdf', 1000, '2');
select pg_temp.sign_out();

select results_eq(
	format($$ select mailbox_id, subject, contact_address, contact_name, archived_at is null from public.mail_conversations where id = %s $$, pg_temp.conversation_id('a', '<t1@pgtap.invalid>')),
	format($$ values (%s::bigint, 'Vraag over de stand', 'klant@pgtap.invalid', 'Klant', true) $$, pg_temp.mailbox_id('a')),
	'a new mail starts a conversation with its sender, in its mailbox'
);

select results_eq(
	$$ select member.discord_handle, notification.kind::text, notification.title, notification.body, notification.href
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle like 'mb\_%' $$,
	format($$ values ('mb_holder', 'mail', 'Nieuwe mail van Klant', 'Vraag over de stand', '/dashboard/berichten/mail/?id=%s') $$, pg_temp.conversation_id('a', '<t1@pgtap.invalid>')),
	'the holder hears about it, with the subject and a link to the conversation'
);

select pg_temp.receive('a', '<t3@pgtap.invalid>', 'klant@pgtap.invalid', 'Nog een vraag', '<onbekend@elders.invalid>', array['<t1@pgtap.invalid>']);
select is(
	pg_temp.conversation_id('a', '<t3@pgtap.invalid>'),
	pg_temp.conversation_id('a', '<t1@pgtap.invalid>'),
	'a mail whose References name a stored mail joins its conversation'
);

select pg_temp.receive('a', '<t4@pgtap.invalid>', 'ander@pgtap.invalid', 'Iets anders');
select isnt(
	pg_temp.conversation_id('a', '<t4@pgtap.invalid>'),
	pg_temp.conversation_id('a', '<t1@pgtap.invalid>'),
	'a mail that answers nothing stored starts a conversation of its own'
);

select pg_temp.receive('b', '<t1@pgtap.invalid>', 'klant@pgtap.invalid', 'Dezelfde vraag aan b', null, array['<t4@pgtap.invalid>']);
select isnt(
	pg_temp.conversation_id('b', '<t1@pgtap.invalid>'),
	pg_temp.conversation_id('a', '<t1@pgtap.invalid>'),
	'the same mail in another mailbox is stored there, in a conversation of that mailbox'
);

select is(
	(select mailbox_id from public.mail_conversations where id = pg_temp.conversation_id('b', '<t1@pgtap.invalid>')),
	pg_temp.mailbox_id('b'),
	'a mailbox never threads into the conversations of another'
);

select pg_temp.as_mail_sync();
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject)
values ('in', pg_temp.mailbox_id('a'), '<t1@pgtap.invalid>', 'klant@pgtap.invalid', 'pgtap-a@dutchanimecommunity.nl', 'Vraag over de stand')
on conflict (mailbox_id, message_id) do nothing;
select pg_temp.sign_out();
select is(
	(select count(*) from public.mail_messages where mailbox_id = pg_temp.mailbox_id('a') and message_id = '<t1@pgtap.invalid>'),
	1::bigint,
	'the same mail fetched twice is stored once'
);

select is(
	(select count(*) from public.mail_conversations as conversation
	where conversation.mailbox_id in (pg_temp.mailbox_id('a'), pg_temp.mailbox_id('b'))
		and not exists (select 1 from public.mail_messages as mail where mail.conversation_id = conversation.id)),
	0::bigint,
	'and leaves no empty conversation behind'
);

select pg_temp.receive('c', '<t7@pgtap.invalid>', 'pers@pgtap.invalid', 'Aan niemand');
select is(pg_temp.notified('Aan niemand'), 'mb_developer', 'a mail in a mailbox without a holder goes to the web developers');

update public.members set rank = 'trial_yakuza' where discord_handle = 'mb_dropped';
select pg_temp.receive('b', '<t8@pgtap.invalid>', 'pers@pgtap.invalid', 'Aan een gezakte houder');
select is(pg_temp.notified('Aan een gezakte houder'), 'mb_developer', 'and so does a mail in a mailbox whose holder dropped below yakuza');

select pg_temp.as_mail_sync();
select throws_ok(
	format($$ update public.mail_messages set body = 'anders' where id = %s $$, pg_temp.mail_id('a', '<t1@pgtap.invalid>')),
	'42501',
	null,
	'mail-sync never changes a mail that came in'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 3. Reading and answering mail
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mb_holder');

select is(
	(select count(*) from public.mail_messages where mailbox_id = pg_temp.mailbox_id('a')),
	pg_temp.mail_count('a'),
	'the holder reads all mail of their mailbox'
);
select is(
	(select count(*) from public.mail_messages where mailbox_id <> pg_temp.mailbox_id('a')),
	0::bigint,
	'and no other mail'
);
select is(
	(select count(*) from public.mail_conversations where mailbox_id <> pg_temp.mailbox_id('a')),
	0::bigint,
	'nor the conversations of another mailbox'
);
select is(
	(select count(*) from public.mail_attachments where mail_message_id = pg_temp.mail_id('a', '<t1@pgtap.invalid>')),
	1::bigint,
	'the holder reads the attachments of their mail'
);

select ok(
	public.reply_to_message(null, pg_temp.conversation_id('a', '<t1@pgtap.invalid>'), '  Komt goed!  ') is not null,
	'the holder answers a mail'
);

select results_eq(
	$$ select from_address, to_address, subject, body, in_reply_to, reference_ids, conversation_id, sent_at is null
	from public.mail_messages where direction = 'out' and body = 'Komt goed!' $$,
	format(
		$$ values ('pgtap-a@dutchanimecommunity.nl', 'klant@pgtap.invalid', 'Re: Vraag over de stand', 'Komt goed!', '<t3@pgtap.invalid>', array['<t1@pgtap.invalid>', '<t3@pgtap.invalid>'], %s::bigint, true) $$,
		pg_temp.conversation_id('a', '<t1@pgtap.invalid>')
	),
	'the answer goes from the mailbox to the sender, answering their newest mail with the whole chain, and waits for SMTP'
);

select is(
	(select count(*) from public.mail_messages where conversation_id = pg_temp.conversation_id('a', '<t1@pgtap.invalid>') and direction = 'in' and read_at is null),
	0::bigint,
	'answering marks the mail of the conversation read'
);

select lives_ok(
	format($$ update public.mail_messages set read_at = null where id = %s $$, pg_temp.mail_id('a', '<t1@pgtap.invalid>')),
	'the holder marks a mail unread'
);

select throws_ok(
	$$ update public.mail_messages set to_address = 'iemand@example.nl' where body = 'Komt goed!' $$,
	'42501',
	null,
	'nobody changes where an answer goes'
);

select throws_ok(
	format($$ delete from public.mail_messages where id = %s $$, pg_temp.mail_id('a', '<t1@pgtap.invalid>')),
	'42501',
	null,
	'mail is never removed from the browser'
);

select throws_ok(
	format($$ insert into public.mail_conversations (mailbox_id, contact_address) values (%s, 'iemand@example.nl') $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'nobody starts a conversation from the browser'
);

-- mail-sync sends the answer, and the sender replies to it: their reply names the answer in In-Reply-To.
select pg_temp.as_mail_sync();
update public.mail_messages set sent_at = now(), message_id = '<antwoord-1@dutchanimecommunity.nl>' where body = 'Komt goed!';
select pg_temp.sign_out();
select pg_temp.receive('a', '<t2@pgtap.invalid>', 'klant@pgtap.invalid', 'Dank je', '<antwoord-1@dutchanimecommunity.nl>', array['<t1@pgtap.invalid>', '<t3@pgtap.invalid>', '<antwoord-1@dutchanimecommunity.nl>']);
select is(
	pg_temp.conversation_id('a', '<t2@pgtap.invalid>'),
	pg_temp.conversation_id('a', '<t1@pgtap.invalid>'),
	'a reply to an answer joins its conversation'
);

select pg_temp.sign_in('mb_holder');
update public.mail_conversations set archived_at = now() where id = pg_temp.conversation_id('a', '<t4@pgtap.invalid>');
select ok(
	(select archived_at is not null from public.mail_conversations where id = pg_temp.conversation_id('a', '<t4@pgtap.invalid>')),
	'the holder archives a conversation'
);

select lives_ok(
	format($$ select public.reply_to_message(null, %s, 'Gezien.') $$, pg_temp.conversation_id('a', '<t4@pgtap.invalid>')),
	'the holder answers in an archived conversation'
);
select ok(
	(select archived_at is not null from public.mail_conversations where id = pg_temp.conversation_id('a', '<t4@pgtap.invalid>')),
	'an answer of our own leaves it in the archive'
);

select pg_temp.receive('a', '<t6@pgtap.invalid>', 'ander@pgtap.invalid', 'Toch nog iets', '<t4@pgtap.invalid>');
select ok(
	(select archived_at is null from public.mail_conversations where id = pg_temp.conversation_id('a', '<t4@pgtap.invalid>')),
	'a new mail from them takes it out of the archive'
);

select pg_temp.sign_in('mb_head_yakuza');
select is((select count(*) from public.mail_messages), 0::bigint, 'a yakuza without a mailbox reads no mail');
update public.mail_conversations set archived_at = now() where id = pg_temp.conversation_id('a', '<t1@pgtap.invalid>');
select throws_ok(
	format($$ select public.reply_to_message(null, %s, 'Hoi') $$, pg_temp.conversation_id('a', '<t1@pgtap.invalid>')),
	'42501',
	null,
	'nor answers it'
);
select pg_temp.sign_out();
select ok(
	(select archived_at is null from public.mail_conversations where id = pg_temp.conversation_id('a', '<t1@pgtap.invalid>')),
	'nor archives it'
);

select pg_temp.sign_in('mb_dropped');
select is((select count(*) from public.mail_messages), 0::bigint, 'a holder who dropped below yakuza reads no mail of their mailbox');
select throws_ok(
	format($$ select public.reply_to_message(null, %s, 'Hoi') $$, pg_temp.conversation_id('b', '<t8@pgtap.invalid>')),
	'42501',
	null,
	'nor answers it'
);

select pg_temp.sign_in('mb_oyabun');
select is((select count(*) from public.mail_messages where direction = 'in'), 0::bigint, 'Berichten alone reads no mail');

select pg_temp.sign_in('mb_member');
select is((select count(*) from public.mail_conversations), 0::bigint, 'a member reads no conversations');

select pg_temp.sign_in('mb_developer');
select is(
	(select count(*) from public.mail_messages where mailbox_id in (pg_temp.mailbox_id('a'), pg_temp.mailbox_id('b'), pg_temp.mailbox_id('c'))),
	pg_temp.mail_count('a') + pg_temp.mail_count('b') + pg_temp.mail_count('c'),
	'a web developer reads the mail of every mailbox'
);
select public.reply_to_message(null, pg_temp.conversation_id('b', '<t8@pgtap.invalid>'), 'Wij kijken ernaar.');
select results_eq(
	$$ select from_address from public.mail_messages where body = 'Wij kijken ernaar.' $$,
	$$ values ('pgtap-b@dutchanimecommunity.nl') $$,
	'and answers it, from the mailbox of the conversation'
);

select pg_temp.as_anon();
select throws_ok(
	$$ select * from public.mail_conversations $$,
	'42501',
	null,
	'anon reads no conversations'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 4. Answering a form
-- ---------------------------------------------------------------------------------------------------

select public.submit_form_message('help_mee', 'Name Surname', 'helper@pgtap.invalid', 'Een onderwerp', 'Ik wil helpen.', '/contact/');

select pg_temp.sign_in('mb_oyabun');
select public.reply_to_message((select id from public.form_messages where email = 'helper@pgtap.invalid'), null, 'Wat leuk!');
select public.reply_to_message((select id from public.form_messages where email = 'helper@pgtap.invalid'), null, 'Nog één ding.');

select results_eq(
	$$ select from_address, to_address, count(distinct conversation_id) from public.mail_messages
	where form_message_id = (select id from public.form_messages where email = 'helper@pgtap.invalid')
	group by from_address, to_address $$,
	$$ values ('contact@dutchanimecommunity.nl', 'helper@pgtap.invalid', 1::bigint) $$,
	'Berichten answers a form from contact@, every answer in the one conversation of that form, and reads the answers'
);
select pg_temp.sign_out();

select results_eq(
	$$ select mailbox.address, conversation.contact_address, conversation.contact_name
	from public.mail_conversations as conversation
	join public.mailboxes as mailbox on mailbox.id = conversation.mailbox_id
	where conversation.id = (select conversation_id from public.mail_messages where body = 'Wat leuk!') $$,
	$$ values ('contact@dutchanimecommunity.nl', 'helper@pgtap.invalid', 'Name Surname') $$,
	'the conversation of a form is in contact@, with whoever sent the form'
);

-- The helper replies by mail to the first answer, once it went out.
select pg_temp.as_mail_sync();
update public.mail_messages set sent_at = now(), message_id = '<formulier-1@dutchanimecommunity.nl>' where body = 'Wat leuk!';
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, in_reply_to)
values (
	'in',
	(select id from public.mailboxes where address = 'contact@dutchanimecommunity.nl'),
	'<helper-1@pgtap.invalid>',
	'helper@pgtap.invalid',
	'contact@dutchanimecommunity.nl',
	'Re: [Help mee] Je bericht aan Dutch Anime Community',
	'<formulier-1@dutchanimecommunity.nl>'
);
select pg_temp.sign_out();
select is(
	(select conversation_id from public.mail_messages where message_id = '<helper-1@pgtap.invalid>'),
	(select conversation_id from public.mail_messages where body = 'Wat leuk!'),
	'a reply by mail to the answer of a form joins the conversation of that form'
);

select pg_temp.sign_in('mb_oyabun');
select is(
	(select count(*) from public.mail_messages where message_id = '<helper-1@pgtap.invalid>'),
	0::bigint,
	'Berichten does not read that reply: it is mail of contact@'
);
select public.reply_to_message((select id from public.form_messages where email = 'helper@pgtap.invalid'), null, 'Graag!');
select results_eq(
	$$ select in_reply_to from public.mail_messages where body = 'Graag!' $$,
	$$ values ('<helper-1@pgtap.invalid>') $$,
	'a later answer to the form answers that reply'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 5. The files of a mail
-- ---------------------------------------------------------------------------------------------------

-- A file stays in the mailbox: its row says where it is in the mail, and the Edge Function mail-attachment fetches it.
select pg_temp.as_mail_sync();
select throws_ok(
	format($$ insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part) values (%s, 'x.pdf', 'application/pdf', 1, 'twee') $$, pg_temp.mail_id('a', '<t1@pgtap.invalid>')),
	'23514',
	null,
	'a file is found by its IMAP part number'
);

select pg_temp.sign_in('mb_holder');
select throws_ok(
	format($$ insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part) values (%s, 'x.pdf', 'application/pdf', 1, '3') $$, pg_temp.mail_id('a', '<t1@pgtap.invalid>')),
	'42501',
	null,
	'nobody adds a file from the browser'
);

select pg_temp.sign_in('mb_oyabun');
select is((select count(*) from public.mail_attachments), 0::bigint, 'Berichten alone reads no files of mail');

select pg_temp.sign_out();

select * from finish();

rollback;
