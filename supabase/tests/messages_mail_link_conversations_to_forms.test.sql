-- pgTAP tests for the conversation of a form (migration link_conversations_to_forms): that there is one
-- reply_to_message(), whose first answer to a form makes its conversation, which every later answer finds, and which
-- stores an answer's closing; that a reply by mail to an answer joins it, takes the form out
-- of the archive, makes it unread unless it came in read, and tells who may use "Formulieren" and who holds contact@,
-- each once, with a link to the form; that the Oyabun reads that
-- conversation, its mail and its files and nothing else of contact@, and that reading the form reads its replies; that a
-- holder of contact@ keeps it as mail of the mailbox with its files, but reads no form and does not archive, delete or
-- answer the conversation; that the conversation of a form stays when its
-- replies leave the server, and goes with its form. Everything runs in one transaction that is rolled back at the end; it
-- makes its own people, forms and mail.

begin;

select plan(31);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ec000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-form-conversation-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7960000000000000' || person.number,
	('ec000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'fc_oyabun', 'oyabun'),
		(2, 'fc_holder', 'yakuza'),
		(3, 'fc_member', 'member'),
		(4, 'fc_both', 'oyabun')
) as person (number, handle, rank);

-- fc_holder holds contact@, the mailbox every answer to a form goes out from, and so does fc_both, an Oyabun too; fc_oyabun
-- holds no mailbox, fc_member nothing at all. mail-sync
-- finds the replies in its inbox (which migration sync_mail_both_ways made), and keeps the answers it sent in Sent.
insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'contact@dutchanimecommunity.nl' and member.discord_handle in ('fc_holder', 'fc_both');

insert into public.mail_folders (mailbox_id, role, path, uid_validity)
select id, 'sent', 'Sent', '1'
from public.mailboxes
where address = 'contact@dutchanimecommunity.nl';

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

-- The lookups below read as the owner, whoever is signed in. A form goes by its address, a conversation by whoever it
-- is with, a mail by its text: each is unique in this file.
create function pg_temp.form_id(form_email text)
returns bigint
language sql
security definer
as $$
	select id from public.form_messages where email = form_email;
$$;

create function pg_temp.conversation_id(contact text)
returns bigint
language sql
security definer
as $$
	select id from public.mail_conversations where contact_address = contact;
$$;

create function pg_temp.mail_id(mail_body text)
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where body = mail_body;
$$;

create function pg_temp.folder_id(folder_role text)
returns bigint
language sql
security definer
as $$
	select folder.id
	from public.mail_folders as folder
	join public.mailboxes as mailbox on mailbox.id = folder.mailbox_id
	where mailbox.address = 'contact@dutchanimecommunity.nl' and folder.role::text = folder_role;
$$;

-- Who got a notification of kind 'mail' about a mail, each as often as they got one; send_push_for_notification pushes
-- every row.
create function pg_temp.notified(mail_subject text)
returns text
language sql
security definer
as $$
	select coalesce(string_agg(member.discord_handle, ', ' order by member.discord_handle), 'nobody')
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where notification.kind = 'mail' and notification.body like '% · ' || mail_subject and member.discord_handle like 'fc\_%';
$$;

-- Stores a mail that came in to the inbox of contact@, the way mail-sync does: with its sender, its In-Reply-To and its
-- UID there, read when it was opened in webmail before mail-sync fetched it.
create function pg_temp.receive(sender text, mail_message_id text, mail_subject text, mail_body text, reply_to text, uid bigint, is_read boolean)
returns void
language plpgsql
as $$
begin
	perform pg_temp.as_mail_sync();
	insert into public.mail_messages (
		direction,
		mailbox_id,
		folder_id,
		imap_uid,
		is_seen_on_server,
		read_at,
		message_id,
		from_address,
		to_address,
		subject,
		body,
		in_reply_to
	)
	select
		'in',
		id,
		pg_temp.folder_id('inbox'),
		uid,
		is_read,
		case when is_read then now() end,
		mail_message_id,
		sender,
		address,
		mail_subject,
		mail_body,
		reply_to
	from public.mailboxes
	where address = 'contact@dutchanimecommunity.nl';
	perform pg_temp.sign_out();
end;
$$;

-- Two forms, and the Oyabun answers both: the first one twice.
select public.submit_form_message('partners', 'Name Surname', 'fc-a@pgtap.invalid', 'Samen een avond', 'Hebben jullie zin in een avond?', '/partners/');
select public.submit_form_message('contact', 'Second Name', 'fc-b@pgtap.invalid', 'Een vraag', 'Mag ik iets vragen?', '/contact/');

select pg_temp.sign_in('fc_oyabun');
select public.reply_to_message(pg_temp.form_id('fc-a@pgtap.invalid'), null, 'Wat leuk! Op welke dagen kan het?');
select public.reply_to_message(pg_temp.form_id('fc-a@pgtap.invalid'), null, 'En voor hoeveel mensen?', '<p>Groetjes,<br>Name Surname 1</p>');
select public.reply_to_message(pg_temp.form_id('fc-b@pgtap.invalid'), null, 'Natuurlijk.');
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 1. The conversation of a form (5)
-- ---------------------------------------------------------------------------------------------------

select is(
	(select count(*) from pg_proc where proname = 'reply_to_message' and pronamespace = 'public'::regnamespace),
	1::bigint,
	'there is one reply_to_message(), so the API knows which one an answer calls'
);

select is(
	(select closing from public.mail_messages where body = 'En voor hoeveel mensen?'),
	'<p>Groetjes,<br>Name Surname 1</p>',
	'an answer to a form stores the closing the answer field gave'
);

select results_eq(
	$$ select mail.conversation_id, conversation.form_message_id
	from public.mail_messages as mail
	join public.mail_conversations as conversation on conversation.id = mail.conversation_id
	where mail.body in ('Wat leuk! Op welke dagen kan het?', 'En voor hoeveel mensen?')
	group by 1, 2 $$,
	format($$ values (%s::bigint, %s::bigint) $$, pg_temp.conversation_id('fc-a@pgtap.invalid'), pg_temp.form_id('fc-a@pgtap.invalid')),
	'the first answer to a form makes the conversation of that form, and the next answer finds it'
);

select is(
	(select form_message_id from public.mail_conversations where id = pg_temp.conversation_id('fc-b@pgtap.invalid')),
	pg_temp.form_id('fc-b@pgtap.invalid'),
	'another form gets a conversation of its own'
);

select throws_ok(
	format(
		$$ insert into public.mail_conversations (mailbox_id, contact_address, form_message_id) select id, 'fc-a@pgtap.invalid', %s from public.mailboxes where address = 'contact@dutchanimecommunity.nl' $$,
		pg_temp.form_id('fc-a@pgtap.invalid')
	),
	'23505',
	null,
	'a form has one conversation'
);

-- mail-sync sends the first answer under a Message-ID of its own, and the Oyabun puts the form in the archive.
update public.mail_messages
set message_id = '<fc-answer-1@dutchanimecommunity.nl>', sent_at = now()
where body = 'Wat leuk! Op welke dagen kan het?';

select pg_temp.sign_in('fc_oyabun');
update public.form_messages set archived_at = now() where id = pg_temp.form_id('fc-a@pgtap.invalid');
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 2. A reply by mail (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.receive(
	'fc-a@pgtap.invalid',
	'<fc-reply-1@pgtap.invalid>',
	'Re: [Partners] Je bericht aan Dutch Anime Community',
	'Vrijdagen en zaterdagen in maart. Hierbij de plattegrond.',
	'<fc-answer-1@dutchanimecommunity.nl>',
	7,
	false
);
select pg_temp.receive('fc-other@pgtap.invalid', '<fc-other-1@pgtap.invalid>', 'Een losse vraag', 'Een losse vraag aan contact@', null, 8, false);

select pg_temp.as_mail_sync();
insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part)
values
	(pg_temp.mail_id('Vrijdagen en zaterdagen in maart. Hierbij de plattegrond.'), 'plattegrond-zaal.pdf', 'application/pdf', 240000, '2'),
	(pg_temp.mail_id('Een losse vraag aan contact@'), 'los.pdf', 'application/pdf', 1000, '2');
select pg_temp.sign_out();

select is(
	(select conversation_id from public.mail_messages where message_id = '<fc-reply-1@pgtap.invalid>'),
	pg_temp.conversation_id('fc-a@pgtap.invalid'),
	'a reply by mail to an answer joins the conversation of the form'
);

select results_eq(
	format($$ select archived_at is null, read_at is null from public.form_messages where id = %s $$, pg_temp.form_id('fc-a@pgtap.invalid')),
	$$ values (true, true) $$,
	'it takes the form out of the archive and makes it unread, so it shows in the inbox of "Formulieren" and its count'
);

select is(
	pg_temp.notified('Re: [Partners] Je bericht aan Dutch Anime Community'),
	'fc_both, fc_holder, fc_oyabun',
	'it tells who may use "Formulieren" and who holds contact@, each once, and nobody with neither'
);

select results_eq(
	$$ select distinct href from public.notifications where body like '% · Re: [Partners] Je bericht aan Dutch Anime Community' $$,
	format($$ values ('/dashboard/berichten/?id=%s') $$, pg_temp.form_id('fc-a@pgtap.invalid')),
	'with a link to the form in "Formulieren"'
);

select is(pg_temp.notified('Een losse vraag'), 'fc_both, fc_holder', 'another mail to contact@ still tells its holders alone');


-- ---------------------------------------------------------------------------------------------------
-- 3. What the Oyabun reads (7)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('fc_oyabun');

select results_eq(
	$$ select id from public.mail_conversations order by id $$,
	format($$ values (%s::bigint), (%s::bigint) $$, pg_temp.conversation_id('fc-a@pgtap.invalid'), pg_temp.conversation_id('fc-b@pgtap.invalid')),
	'the Oyabun reads the conversations of forms, and no other conversation of contact@'
);

select results_eq(
	format($$ select direction::text, body from public.mail_messages where conversation_id = %s order by id $$, pg_temp.conversation_id('fc-a@pgtap.invalid')),
	$$ values
		('out', 'Wat leuk! Op welke dagen kan het?'),
		('out', 'En voor hoeveel mensen?'),
		('in', 'Vrijdagen en zaterdagen in maart. Hierbij de plattegrond.') $$,
	'and every mail in the conversation of a form: the answers and the reply'
);

select is(
	(select count(*) from public.mail_messages where body = 'Een losse vraag aan contact@'),
	0::bigint,
	'but no mail of another conversation of contact@'
);

select results_eq(
	$$ select file_name from public.mail_attachments $$,
	$$ values ('plattegrond-zaal.pdf') $$,
	'the Oyabun reads the file of the reply, and no file of other mail'
);

select is(
	(select count(*) from public.mailboxes) + (select count(*) from public.mail_folders),
	0::bigint,
	'nor a mailbox or its folders: "Mail" stays closed to them, and mail-attachment looks up where a file is itself'
);

update public.mail_messages set read_at = now() where body = 'Vrijdagen en zaterdagen in maart. Hierbij de plattegrond.';
select pg_temp.sign_out();
select is(
	(select read_at from public.mail_messages where body = 'Vrijdagen en zaterdagen in maart. Hierbij de plattegrond.'),
	null,
	'the Oyabun does not change the mail of contact@ itself'
);

select pg_temp.sign_in('fc_oyabun');
update public.form_messages set read_at = now() where id = pg_temp.form_id('fc-a@pgtap.invalid');
select pg_temp.sign_out();
select isnt(
	(select read_at from public.mail_messages where body = 'Vrijdagen en zaterdagen in maart. Hierbij de plattegrond.'),
	null,
	'reading the form reads its reply, so mail-sync marks it read in contact@ on the server'
);

-- The Oyabun puts the form in the archive again, and a second reply comes in that was opened in webmail first.
select pg_temp.sign_in('fc_oyabun');
update public.form_messages set archived_at = now() where id = pg_temp.form_id('fc-a@pgtap.invalid');
select pg_temp.sign_out();
select pg_temp.receive('fc-a@pgtap.invalid', '<fc-reply-2@pgtap.invalid>', 'Re: [Partners] Je bericht aan Dutch Anime Community', 'Tot dan!', '<fc-answer-1@dutchanimecommunity.nl>', 9, true);

select results_eq(
	format($$ select archived_at is null, read_at is not null from public.form_messages where id = %s $$, pg_temp.form_id('fc-a@pgtap.invalid')),
	$$ values (true, true) $$,
	'a reply already read in webmail takes the form out of the archive, and leaves it read'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. Who else (7)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('fc_holder');
select is(
	(select count(*) from public.mail_messages where conversation_id = pg_temp.conversation_id('fc-a@pgtap.invalid')),
	4::bigint,
	'a holder of contact@ still reads the conversation of a form as mail of the mailbox, which "Mail" leaves out'
);
select is(
	(select count(*) from public.mail_attachments),
	2::bigint,
	'and the files of every mail they read, through the same policy as the Oyabun'
);
select is((select count(*) from public.form_messages), 0::bigint, 'but not the form itself, which stays the Oyabun''s');

update public.mail_conversations set archived_at = now() where id = pg_temp.conversation_id('fc-a@pgtap.invalid');
delete from public.mail_conversations where id = pg_temp.conversation_id('fc-a@pgtap.invalid');
select throws_ok(
	format($$ select public.reply_to_message(null, %s, 'Hoi') $$, pg_temp.conversation_id('fc-a@pgtap.invalid')),
	'42501',
	null,
	'nor answers the conversation of a form as mail'
);
select pg_temp.sign_out();
select is(
	(select archived_at from public.mail_conversations where id = pg_temp.conversation_id('fc-a@pgtap.invalid')),
	null,
	'nor archives it'
);
select isnt(pg_temp.conversation_id('fc-a@pgtap.invalid'), null, 'nor deletes it');

select pg_temp.sign_in('fc_member');
select is(
	(select count(*) from public.mail_conversations) + (select count(*) from public.mail_messages) + (select count(*) from public.mail_attachments),
	0::bigint,
	'a member without Berichten reads none of it'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 5. Replies that leave the server (2)
-- ---------------------------------------------------------------------------------------------------

-- Both replies are deleted in webmail; the other mail stays in the inbox.
select pg_temp.as_mail_sync();
select is(
	public.remove_vanished_mail(pg_temp.folder_id('inbox'), array[8]::bigint[], 9),
	2,
	'the replies that left the inbox on the server leave the dashboard'
);
select pg_temp.sign_out();

select results_eq(
	format($$ select body from public.mail_messages where conversation_id = %s order by id $$, pg_temp.conversation_id('fc-a@pgtap.invalid')),
	$$ values ('Wat leuk! Op welke dagen kan het?'), ('En voor hoeveel mensen?') $$,
	'but the conversation of the form stays, with its answers'
);


-- ---------------------------------------------------------------------------------------------------
-- 6. The form goes (4)
-- ---------------------------------------------------------------------------------------------------

-- mail-sync put the first answer in Sent; then the Oyabun removes the form ("Verwijderen").
update public.mail_messages
set folder_id = pg_temp.folder_id('sent'), imap_uid = 3
where body = 'Wat leuk! Op welke dagen kan het?';

select pg_temp.sign_in('fc_oyabun');
delete from public.form_messages where id = pg_temp.form_id('fc-a@pgtap.invalid');
select pg_temp.sign_out();

select is(pg_temp.conversation_id('fc-a@pgtap.invalid'), null, 'removing a form takes its conversation with it');

select is(
	(select count(*) from public.mail_messages where to_address = 'fc-a@pgtap.invalid'),
	0::bigint,
	'and its answers, as "Verwijderen" says'
);

select results_eq(
	format($$ select uid from public.mail_server_removals where folder_id = %s $$, pg_temp.folder_id('sent')),
	$$ values (3::bigint) $$,
	'an answer already in Sent goes on the list for the server''s Trash'
);

select isnt(pg_temp.conversation_id('fc-b@pgtap.invalid'), null, 'another form keeps its conversation');

select * from finish();

rollback;
