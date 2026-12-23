-- pgTAP tests for syncing the mail both ways (migration sync_mail_both_ways): who reads a mailbox's folders; that a
-- mail's place on the server is unique per folder and always in its own mailbox; who deletes a conversation, and that
-- its mails then go on the list for the server's Trash (not one already in Trash, not one without a place); that the
-- nightly clean-up fills that list the same way; that only mail-sync reads the list, resets a folder and removes the
-- mail that left the server, and what those two functions do; and what mail-sync may change.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, mailboxes and mail.

begin;

select plan(36);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e8000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-mailsync-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7800000000000000' || person.number,
	('e8000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ms_holder', 'yakuza'),
		(2, 'ms_member', 'member')
) as person (number, handle, rank);

-- Mailbox a is held by the yakuza, b by nobody.
insert into public.mailboxes (address)
values
	('pgtap-sync-a@dutchanimecommunity.nl'),
	('pgtap-sync-b@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
values (
	(select id from public.mailboxes where address = 'pgtap-sync-a@dutchanimecommunity.nl'),
	(select id from public.members where discord_handle = 'ms_holder')
);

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
	select id from public.mailboxes where address = 'pgtap-sync-' || letter || '@dutchanimecommunity.nl';
$$;

create function pg_temp.folder_id(letter text, folder_role public.mail_folder_role)
returns bigint
language sql
security definer
as $$
	select id from public.mail_folders where mailbox_id = pg_temp.mailbox_id(letter) and role = folder_role;
$$;

create function pg_temp.mail_id(mail_message_id text)
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where message_id = mail_message_id;
$$;

create function pg_temp.conversation_id(mail_message_id text)
returns bigint
language sql
security definer
as $$
	select conversation_id from public.mail_messages where message_id = mail_message_id;
$$;

create function pg_temp.removal_count()
returns bigint
language sql
security definer
as $$
	select count(*) from public.mail_server_removals where mailbox_id in (pg_temp.mailbox_id('a'), pg_temp.mailbox_id('b'));
$$;

-- A mail that came in to mailbox a, stored by mail-sync at a place on the server (or none).
create function pg_temp.receive(mail_message_id text, sender text, folder public.mail_folder_role, uid bigint)
returns void
language plpgsql
as $$
begin
	perform pg_temp.as_mail_sync();
	insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, message_id, from_address, to_address, subject, body)
	values ('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', folder), uid, mail_message_id, sender, 'pgtap-sync-a@dutchanimecommunity.nl', 'Vraag', 'Hoi');
	perform pg_temp.sign_out();
end;
$$;

-- The folders mail-sync finds on the server, with the UIDVALIDITY it read.
select pg_temp.as_mail_sync();
insert into public.mail_folders (mailbox_id, role, path, uid_validity)
values
	(pg_temp.mailbox_id('a'), 'inbox', 'INBOX', '1700000000'),
	(pg_temp.mailbox_id('a'), 'sent', 'INBOX.Sent', '1700000001'),
	(pg_temp.mailbox_id('a'), 'trash', 'INBOX.Trash', '1700000002'),
	(pg_temp.mailbox_id('b'), 'inbox', 'INBOX', '1700000003');
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 1. The folders: who reads them
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_holder');
select results_eq(
	$$ select role::text from public.mail_folders order by role $$,
	$$ values ('inbox'), ('sent'), ('trash') $$,
	'whoever holds a mailbox reads its folders, and only those'
);

select pg_temp.sign_in('ms_member');
select is_empty(
	$$ select 1 from public.mail_folders $$,
	'a member who may use no mailbox reads no folder'
);

select throws_ok(
	format($$ insert into public.mail_folders (mailbox_id, role, path) values (%s, 'archive', 'Archive') $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'a member cannot add a folder'
);
select pg_temp.sign_out();

select pg_temp.as_mail_sync();
select throws_ok(
	format($$ insert into public.mail_folders (mailbox_id, role, path) values (%s, 'inbox', 'INBOX2') $$, pg_temp.mailbox_id('a')),
	'23505',
	null,
	'a mailbox has one folder per role'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 2. A mail's place on the server
-- ---------------------------------------------------------------------------------------------------

select pg_temp.receive('<s1@pgtap.invalid>', 'een@pgtap.invalid', 'inbox', 5);

select lives_ok(
	$$ select pg_temp.receive('<s2@pgtap.invalid>', 'twee@pgtap.invalid', 'trash', 5) $$,
	'the same UID may be in two folders'
);

select throws_ok(
	$$ select pg_temp.receive('<s3@pgtap.invalid>', 'drie@pgtap.invalid', 'inbox', 5) $$,
	'23505',
	null,
	'a UID is in a folder only once'
);

select pg_temp.as_mail_sync();
select throws_ok(
	format(
		$$ insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, message_id, from_address, to_address) values ('in', %s, %s, 9, '<s4@pgtap.invalid>', 'vier@pgtap.invalid', 'pgtap-sync-a@dutchanimecommunity.nl') $$,
		pg_temp.mailbox_id('a'),
		pg_temp.folder_id('b', 'inbox')
	),
	'23503',
	null,
	'a mail cannot be in a folder of another mailbox'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 3. "Verwijderen": who deletes a conversation, and what goes to the server's Trash
-- ---------------------------------------------------------------------------------------------------

-- A conversation with a mail in the inbox, an answer in Sent and one without a place.
select pg_temp.receive('<d1@pgtap.invalid>', 'weg@pgtap.invalid', 'inbox', 11);
insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, conversation_id, message_id, from_address, to_address, subject, sent_at)
values
	('out', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'sent'), 3, pg_temp.conversation_id('<d1@pgtap.invalid>'), '<d2@pgtap.invalid>', 'pgtap-sync-a@dutchanimecommunity.nl', 'weg@pgtap.invalid', 'Re: Vraag', now()),
	('out', pg_temp.mailbox_id('a'), null, null, pg_temp.conversation_id('<d1@pgtap.invalid>'), '<d3@pgtap.invalid>', 'pgtap-sync-a@dutchanimecommunity.nl', 'weg@pgtap.invalid', 'Re: Vraag', now());

select pg_temp.sign_in('ms_member');
select is_empty(
	format($$ delete from public.mail_conversations where id = %s returning id $$, pg_temp.conversation_id('<d1@pgtap.invalid>')),
	'a member who may not use the mailbox deletes no conversation of it'
);
select pg_temp.sign_out();

select ok(
	pg_temp.conversation_id('<d1@pgtap.invalid>') is not null,
	'the conversation is still there'
);

select pg_temp.sign_in('ms_holder');
select isnt_empty(
	format($$ delete from public.mail_conversations where id = %s returning id $$, pg_temp.conversation_id('<d1@pgtap.invalid>')),
	'whoever may use the mailbox deletes its conversation'
);
select pg_temp.sign_out();

select ok(
	pg_temp.mail_id('<d1@pgtap.invalid>') is null and pg_temp.mail_id('<d2@pgtap.invalid>') is null,
	'its mails go with it'
);

select results_eq(
	$$ select folder.role::text, removal.uid, removal.uid_validity from public.mail_server_removals as removal join public.mail_folders as folder on folder.id = removal.folder_id order by folder.role $$,
	$$ values ('inbox', 11::bigint, '1700000000'), ('sent', 3::bigint, '1700000001') $$,
	'the mails with a place on the server go on the Trash list, with their UIDVALIDITY; the one without a place does not'
);

select pg_temp.sign_in('ms_holder');
select throws_ok(
	$$ select * from public.mail_server_removals $$,
	'42501',
	null,
	'a member cannot read the Trash list'
);
select pg_temp.sign_out();

-- A mail already in Trash is not listed again.
delete from public.mail_server_removals;
delete from public.mail_conversations where id = pg_temp.conversation_id('<s2@pgtap.invalid>');

select is(
	pg_temp.removal_count(),
	0::bigint,
	'a mail already in the server''s Trash is not listed'
);

select pg_temp.as_mail_sync();
select lives_ok(
	$$ delete from public.mail_server_removals $$,
	'mail-sync empties the Trash list'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 4. The nightly clean-up lists what it deletes the same way
-- ---------------------------------------------------------------------------------------------------

select pg_temp.receive('<o1@pgtap.invalid>', 'oud@pgtap.invalid', 'inbox', 21);
update public.mail_conversations set last_message_at = now() - interval '3 years' where id = pg_temp.conversation_id('<o1@pgtap.invalid>');

select private.remove_expired_data();

select results_eq(
	$$ select uid from public.mail_server_removals $$,
	$$ values (21::bigint) $$,
	'a conversation the clean-up deletes puts its mails on the Trash list'
);
delete from public.mail_server_removals;


-- ---------------------------------------------------------------------------------------------------
-- 5. A folder the server rebuilt
-- ---------------------------------------------------------------------------------------------------

select pg_temp.receive('<r1@pgtap.invalid>', 'reset@pgtap.invalid', 'inbox', 31);
insert into public.mail_server_removals (mailbox_id, folder_id, uid, uid_validity)
values (pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 99, '1700000000');
update public.mail_folders set last_uid = 31, highest_modseq = '500' where id = pg_temp.folder_id('a', 'inbox');

select pg_temp.sign_in('ms_holder');
select throws_ok(
	format($$ select public.reset_mail_folder(%s, '1800000000') $$, pg_temp.folder_id('a', 'inbox')),
	'42501',
	null,
	'a member cannot reset a folder'
);
select pg_temp.sign_out();

select pg_temp.as_mail_sync();
select lives_ok(
	format($$ select public.reset_mail_folder(%s, '1800000000') $$, pg_temp.folder_id('a', 'inbox')),
	'mail-sync resets a folder the server rebuilt'
);
select pg_temp.sign_out();

select results_eq(
	format($$ select uid_validity, last_uid, highest_modseq from public.mail_folders where id = %s $$, pg_temp.folder_id('a', 'inbox')),
	$$ values ('1800000000', null::bigint, null::text) $$,
	'the folder keeps the new UIDVALIDITY and starts over'
);

select ok(
	(select imap_uid is null and folder_id = pg_temp.folder_id('a', 'inbox') from public.mail_messages where id = pg_temp.mail_id('<r1@pgtap.invalid>')),
	'its mails keep their folder without a UID'
);

select is(
	pg_temp.removal_count(),
	0::bigint,
	'its waiting Trash list goes'
);


-- ---------------------------------------------------------------------------------------------------
-- 6. Mail that left the server
-- ---------------------------------------------------------------------------------------------------

-- Two mails in one conversation, one alone, and an answer in Sent to the one alone.
update public.mail_messages set imap_uid = 40 where id = pg_temp.mail_id('<r1@pgtap.invalid>');
select pg_temp.receive('<v1@pgtap.invalid>', 'samen@pgtap.invalid', 'inbox', 41);
select pg_temp.as_mail_sync();
insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, message_id, from_address, to_address, subject, in_reply_to)
values ('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 42, '<v2@pgtap.invalid>', 'samen@pgtap.invalid', 'pgtap-sync-a@dutchanimecommunity.nl', 'Re: Vraag', '<v1@pgtap.invalid>');
select pg_temp.sign_out();
select pg_temp.receive('<v3@pgtap.invalid>', 'alleen@pgtap.invalid', 'inbox', 43);
insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, conversation_id, message_id, from_address, to_address, subject, sent_at)
values ('out', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'sent'), 7, pg_temp.conversation_id('<v3@pgtap.invalid>'), '<v4@pgtap.invalid>', 'pgtap-sync-a@dutchanimecommunity.nl', 'alleen@pgtap.invalid', 'Re: Vraag', now());

select ok(
	pg_temp.conversation_id('<v1@pgtap.invalid>') = pg_temp.conversation_id('<v2@pgtap.invalid>'),
	'the two mails share a conversation'
);

select pg_temp.sign_in('ms_holder');
select throws_ok(
	format($$ select public.remove_vanished_mail(%s, array[40]::bigint[], 43) $$, pg_temp.folder_id('a', 'inbox')),
	'42501',
	null,
	'a member cannot remove mail as gone from the server'
);
select pg_temp.sign_out();

-- The server's inbox still holds UID 5, 40 and 42.
select pg_temp.as_mail_sync();
select is(
	public.remove_vanished_mail(pg_temp.folder_id('a', 'inbox'), array[5, 40, 42]::bigint[], 43),
	2,
	'mail-sync removes the mails that are no longer in the folder, and says how many'
);
select pg_temp.sign_out();

select ok(
	pg_temp.mail_id('<v1@pgtap.invalid>') is null and pg_temp.mail_id('<v2@pgtap.invalid>') is not null,
	'a gone mail leaves its conversation, which keeps its other mail'
);

select ok(
	pg_temp.mail_id('<v3@pgtap.invalid>') is null and pg_temp.mail_id('<v4@pgtap.invalid>') is null
		and not exists (select 1 from public.mail_conversations where contact_address = 'alleen@pgtap.invalid'),
	'a conversation with no mail that came in left goes, its answer with it'
);

select is(
	pg_temp.removal_count(),
	0::bigint,
	'nothing it removed goes on the Trash list: not the gone mails, not the answer kept in Sent'
);

select pg_temp.as_mail_sync();
select is(
	public.remove_vanished_mail(pg_temp.folder_id('a', 'inbox'), array[5, 40, 42]::bigint[], 43),
	0,
	'a folder that lost nothing removes nothing'
);
select pg_temp.sign_out();


-- A mail newer than the list (it arrived while mail-sync listed the folder) stays.
select pg_temp.receive('<n1@pgtap.invalid>', 'nieuw@pgtap.invalid', 'inbox', 44);
select pg_temp.as_mail_sync();
select is(
	public.remove_vanished_mail(pg_temp.folder_id('a', 'inbox'), array[5, 40, 42]::bigint[], 43),
	0,
	'a mail with a UID above what the list covered is left alone'
);
select pg_temp.sign_out();

-- A conversation that only holds answers, as an answered form does: one answer leaves Sent in webmail.
insert into public.mail_conversations (mailbox_id, subject, contact_address)
values (pg_temp.mailbox_id('a'), '[Vraag] Formulier', 'formulier@pgtap.invalid');
insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, conversation_id, message_id, from_address, to_address, subject, sent_at)
select 'out', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'sent'), answer.uid, conversation.id, answer.message_id, 'pgtap-sync-a@dutchanimecommunity.nl', 'formulier@pgtap.invalid', '[Vraag] Formulier', now()
from public.mail_conversations as conversation, (values (8, '<f1@pgtap.invalid>'), (9, '<f2@pgtap.invalid>')) as answer (uid, message_id)
where conversation.contact_address = 'formulier@pgtap.invalid';

select pg_temp.as_mail_sync();
select is(
	public.remove_vanished_mail(pg_temp.folder_id('a', 'sent'), array[9]::bigint[], 9),
	1,
	'an answer that left Sent leaves the dashboard'
);
select pg_temp.sign_out();

select ok(
	pg_temp.mail_id('<f1@pgtap.invalid>') is null and pg_temp.mail_id('<f2@pgtap.invalid>') is not null
		and exists (select 1 from public.mail_conversations where contact_address = 'formulier@pgtap.invalid'),
	'a conversation of answers only keeps its other answers'
);


-- ---------------------------------------------------------------------------------------------------
-- 7. What mail-sync may change
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_mail_sync();
select lives_ok(
	format(
		$$ update public.mail_messages set read_at = now(), is_seen_on_server = true, folder_id = %s, imap_uid = 50 where id = %s $$,
		pg_temp.folder_id('a', 'trash'),
		pg_temp.mail_id('<v2@pgtap.invalid>')
	),
	'mail-sync marks a mail read and moves its place on the server'
);

select lives_ok(
	format($$ update public.mail_conversations set archived_at = now() where id = %s $$, pg_temp.conversation_id('<v2@pgtap.invalid>')),
	'mail-sync archives a conversation'
);

select lives_ok(
	format($$ update public.mailboxes set old_mail_swept_on = current_date where id = %s $$, pg_temp.mailbox_id('a')),
	'mail-sync notes the day it swept old mail'
);

select throws_ok(
	format($$ update public.mailboxes set syncing_until = now() + interval '2 minutes' where id = %s $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'mail-sync does not claim a mailbox itself: start_mail_sync does'
);

select throws_ok(
	format($$ update public.mail_messages set body = 'anders' where id = %s $$, pg_temp.mail_id('<v2@pgtap.invalid>')),
	'42501',
	null,
	'mail-sync cannot change what a mail says'
);
select pg_temp.sign_out();

select * from finish();

rollback;
