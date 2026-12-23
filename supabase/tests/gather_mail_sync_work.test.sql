-- pgTAP tests for asking the work of mail-sync in one call (migration gather_mail_sync_work): that start_mail_sync adds
-- the mailboxes of the secrets, claims them, and gives a mailbox with its folders and work only to the run that holds
-- it; what find_mail_sync_work lists, and what it leaves out; how finish_mail_sync lets go and stores how a run
-- went; that only mail-sync calls the three; and the triggers that ask mail-sync to send a new answer at once.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, mailboxes and mail.

begin;

select plan(34);

-- ---------------------------------------------------------------------------------------------------
-- Test people, mailboxes, folders and mail, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('e9000000-0000-4000-8000-000000000001', 'pgtap-gather-1@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values ('79000000000000001', 'e9000000-0000-4000-8000-000000000001', 'Name Surname 1', 'gw_holder', 'yakuza');

-- Mailbox a is held by the yakuza and has all four folders; b has only its inbox.
insert into public.mailboxes (address)
values
	('pgtap-gw-a@dutchanimecommunity.nl'),
	('pgtap-gw-b@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-gw-a@dutchanimecommunity.nl' and member.discord_handle = 'gw_holder';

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

-- The lookups below read as the owner, whoever is signed in. A mail goes by its text, unique in this file.
create function pg_temp.mailbox_id(letter text)
returns bigint
language sql
security definer
as $$
	select id from public.mailboxes where address = 'pgtap-gw-' || letter || '@dutchanimecommunity.nl';
$$;

create function pg_temp.folder_id(letter text, folder_role public.mail_folder_role)
returns bigint
language sql
security definer
as $$
	select id from public.mail_folders where mailbox_id = pg_temp.mailbox_id(letter) and role = folder_role;
$$;

create function pg_temp.mail_id(mail_body text)
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where body = mail_body;
$$;

-- The ids of the mails in one list of a mailbox's work, in order of id.
create function pg_temp.listed(letter text, list text)
returns setof bigint
language sql
security definer
as $$
	select (item ->> 'id')::bigint
	from jsonb_array_elements(public.find_mail_sync_work(pg_temp.mailbox_id(letter)) -> list) as item
	order by 1;
$$;

insert into public.mail_folders (mailbox_id, role, path, uid_validity)
values
	(pg_temp.mailbox_id('a'), 'inbox', 'INBOX', '1700000000'),
	(pg_temp.mailbox_id('a'), 'archive', 'INBOX.Archive', '1700000001'),
	(pg_temp.mailbox_id('a'), 'sent', 'INBOX.Sent', '1700000002'),
	(pg_temp.mailbox_id('a'), 'trash', 'INBOX.Trash', '1700000003'),
	(pg_temp.mailbox_id('b'), 'inbox', 'INBOX', '1700000004');

-- Mails that came in to mailbox a, each its own conversation, at a place on the server, with what the dashboard and
-- the server had of their read state.
insert into public.mail_messages (direction, mailbox_id, folder_id, imap_uid, message_id, from_address, to_address, subject, body, read_at, is_seen_on_server)
values
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 1, '<in1@pgtap.invalid>', 'een@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'read here, unread there', now(), false),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 2, '<in2@pgtap.invalid>', 'twee@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'unread here, read there', null, true),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 3, '<in3@pgtap.invalid>', 'drie@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'read on both sides', now(), true),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 4, '<in4@pgtap.invalid>', 'vier@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'read here, not known there', now(), null),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'archive'), 5, '<in5@pgtap.invalid>', 'vijf@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'archived, unread here, read there', null, true),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 6, '<in6@pgtap.invalid>', 'zes@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'in the inbox, archived here', now(), true),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'archive'), 7, '<in7@pgtap.invalid>', 'zeven@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'in Archive, back in the inbox here', now(), true),
	('in', pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'trash'), 8, '<in8@pgtap.invalid>', 'acht@pgtap.invalid', 'pgtap-gw-a@dutchanimecommunity.nl', 'Vraag', 'in Trash, read here, unread there', now(), false);

-- A new mail takes its conversation out of the archive, so the archive is set after the mails came in. The mails in
-- Archive whose conversation is archived, and the one in the inbox that the dashboard archived.
update public.mail_conversations
set archived_at = now()
where id in (
	select conversation_id
	from public.mail_messages
	where body in ('archived, unread here, read there', 'in the inbox, archived here')
);

-- Answers in the conversation of the first mail: one waiting, one refused, one sent and not in Sent, one sent before
-- mail-sync kept answers in Sent, one in Sent with a file still in the bucket, one in Sent whose file is a part of it.
insert into public.mail_messages (direction, mailbox_id, conversation_id, folder_id, imap_uid, from_address, to_address, subject, body, sent_at, send_error, has_no_sent_copy, created_at)
select
	'out',
	pg_temp.mailbox_id('a'),
	(select conversation_id from public.mail_messages where body = 'read here, unread there'),
	answer.folder_id,
	answer.uid,
	'pgtap-gw-a@dutchanimecommunity.nl',
	'een@pgtap.invalid',
	'Re: Vraag',
	answer.body,
	answer.sent_at,
	answer.send_error,
	answer.has_no_sent_copy,
	now() - answer.age
from (
	values
		(null::bigint, null::bigint, 'waiting', null::timestamptz, null, false, interval '5 minutes'),
		(null, null, 'refused', null, '550 no', false, interval '4 minutes'),
		(null, null, 'sent, not in Sent', now(), null, false, interval '3 minutes'),
		(null, null, 'sent long ago', now(), null, true, interval '2 minutes'),
		(pg_temp.folder_id('a', 'sent'), 10, 'in Sent, file in the bucket', now(), null, false, interval '1 minute'),
		(pg_temp.folder_id('a', 'sent'), 11, 'in Sent, file in the mail', now(), null, false, interval '0 minutes')
) as answer (folder_id, uid, body, sent_at, send_error, has_no_sent_copy, age);

insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, storage_path, part)
values
	(pg_temp.mail_id('in Sent, file in the bucket'), 'flyer.pdf', 'application/pdf', 10, 'pgtap-gather/flyer.pdf', null),
	(pg_temp.mail_id('in Sent, file in the mail'), 'poster.pdf', 'application/pdf', 10, null, '2');

insert into public.mail_server_removals (mailbox_id, folder_id, uid, uid_validity)
values (pg_temp.mailbox_id('a'), pg_temp.folder_id('a', 'inbox'), 99, '1700000000');


-- ---------------------------------------------------------------------------------------------------
-- 1. What waits in a mailbox
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select pg_temp.listed('a', 'answers_to_send') $$,
	$$ values (pg_temp.mail_id('waiting')) $$,
	'an answer that waits is to be sent; a refused one is not'
);

select results_eq(
	$$ select pg_temp.listed('a', 'answers_to_file') $$,
	$$ values (pg_temp.mail_id('sent, not in Sent')) $$,
	'a sent answer goes to Sent, but not one sent before mail-sync kept answers there'
);

select results_eq(
	$$ select pg_temp.listed('a', 'answers_with_files') $$,
	$$ values (pg_temp.mail_id('in Sent, file in the bucket')) $$,
	'an answer in Sent with a file still in the bucket has files to move; one whose file is a part of it has none'
);

select is(
	public.find_mail_sync_work(pg_temp.mailbox_id('a')) -> 'answers_with_files' -> 0 -> 'files' -> 0 ->> 'storage_path',
	'pgtap-gather/flyer.pdf',
	'an answer comes with its files and where each is in the bucket'
);

select results_eq(
	$$ select pg_temp.listed('a', 'to_read') $$,
	$$ values (pg_temp.mail_id('read here, unread there')) $$,
	'a mail read in the dashboard and unread on the server is to be marked read, not one whose state there is not known'
);

select results_eq(
	$$ select pg_temp.listed('a', 'to_unread') $$,
	$$ values (pg_temp.mail_id('unread here, read there')), (pg_temp.mail_id('archived, unread here, read there')) $$,
	'a mail unread in the dashboard and read on the server is to be marked unread, in the inbox and in Archive'
);

select is(
	public.find_mail_sync_work(pg_temp.mailbox_id('a')) -> 'to_read' -> 0 ->> 'imap_uid',
	'1',
	'a mail comes with its place on the server'
);

select results_eq(
	$$ select pg_temp.listed('a', 'to_archive') $$,
	$$ values (pg_temp.mail_id('in the inbox, archived here')) $$,
	'a mail in the inbox whose conversation the dashboard archived goes to Archive'
);

select results_eq(
	$$ select pg_temp.listed('a', 'to_inbox') $$,
	$$ values (pg_temp.mail_id('in Archive, back in the inbox here')) $$,
	'a mail in Archive whose conversation is not archived goes back to the inbox'
);

select is(
	public.find_mail_sync_work(pg_temp.mailbox_id('a')) -> 'removals' -> 0 ->> 'uid',
	'99',
	'the Trash list is part of the work'
);

select is(
	public.find_mail_sync_work(pg_temp.mailbox_id('b')),
	'{"answers_to_send": [], "answers_to_file": [], "answers_with_files": [], "to_read": [], "to_unread": [], "to_archive": [], "to_inbox": [], "removals": []}'::jsonb,
	'a mailbox with nothing waiting has every list empty, and sees nothing of another mailbox'
);

-- Thirty answers waiting in mailbox b, in the conversation of a mail that came in there: one run sends the oldest 25.
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
values ('in', pg_temp.mailbox_id('b'), '<b1@pgtap.invalid>', 'een@pgtap.invalid', 'pgtap-gw-b@dutchanimecommunity.nl', 'Vraag', 'to mailbox b');

insert into public.mail_messages (direction, mailbox_id, conversation_id, from_address, to_address, subject, body, created_at)
select
	'out',
	pg_temp.mailbox_id('b'),
	(select conversation_id from public.mail_messages where body = 'to mailbox b'),
	'pgtap-gw-b@dutchanimecommunity.nl',
	'een@pgtap.invalid',
	'Re: Vraag',
	'batch ' || number,
	now() - make_interval(mins => 100 - number)
from generate_series(1, 30) as number;

select is(
	jsonb_array_length(public.find_mail_sync_work(pg_temp.mailbox_id('b')) -> 'answers_to_send'),
	25,
	'one run sends at most 25 answers per mailbox'
);

select is(
	(public.find_mail_sync_work(pg_temp.mailbox_id('b')) -> 'answers_to_send' -> 0 ->> 'id')::bigint,
	pg_temp.mail_id('batch 1'),
	'the oldest answer goes first'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. The start of a run
-- ---------------------------------------------------------------------------------------------------

create temporary table first_start as
select public.start_mail_sync(array['pgtap-gw-new@dutchanimecommunity.nl', 'pgtap-gw-a@dutchanimecommunity.nl']) as started;

select results_eq(
	$$ select item ->> 'address' from first_start, jsonb_array_elements(started) as item order by 1 $$,
	$$ values ('pgtap-gw-a@dutchanimecommunity.nl'), ('pgtap-gw-new@dutchanimecommunity.nl') $$,
	'a run gets every mailbox of its secrets that no other run holds'
);

select isnt_empty(
	$$ select 1 from public.mailboxes where address = 'pgtap-gw-new@dutchanimecommunity.nl' $$,
	'an address of the secrets without a row gets one'
);

select is(
	(select count(*) from public.mailboxes where address like 'pgtap-gw-%' and syncing_until > now() + interval '9 minutes'),
	2::bigint,
	'the run holds those mailboxes for 10 minutes'
);

select is(
	(select jsonb_array_length(item -> 'folders') from first_start, jsonb_array_elements(started) as item where item ->> 'address' = 'pgtap-gw-a@dutchanimecommunity.nl'),
	4,
	'a mailbox the run holds comes with its folders'
);

select is(
	(select item -> 'work' -> 'answers_to_send' -> 0 ->> 'body' from first_start, jsonb_array_elements(started) as item where item ->> 'address' = 'pgtap-gw-a@dutchanimecommunity.nl'),
	'waiting',
	'and with its work'
);

select is(
	public.start_mail_sync(array['pgtap-gw-a@dutchanimecommunity.nl']),
	'[]'::jsonb,
	'a second run does not get a mailbox the first still holds'
);

update public.mailboxes set syncing_until = now() - interval '1 second' where id = pg_temp.mailbox_id('a');

select is(
	jsonb_array_length(public.start_mail_sync(array['pgtap-gw-a@dutchanimecommunity.nl'])),
	1,
	'a mailbox whose lease ran out goes to the next run'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. The end of a run
-- ---------------------------------------------------------------------------------------------------

update public.mailboxes
set paused_until = now() - interval '1 minute', last_error = 'old error'
where id = pg_temp.mailbox_id('a');

select public.finish_mail_sync(jsonb_build_array(jsonb_build_object('address', 'pgtap-gw-a@dutchanimecommunity.nl', 'status', 'synced', 'message', null)));

select results_eq(
	format($$ select syncing_until is null, last_synced_at is not null, paused_until is null, last_error is null from public.mailboxes where id = %s $$, pg_temp.mailbox_id('a')),
	$$ values (true, true, true, true) $$,
	'a run that went well lets go of the mailbox, notes when, and clears the pause and the error'
);

do $$
begin
	perform public.start_mail_sync(array['pgtap-gw-new@dutchanimecommunity.nl']);
end;
$$;

select public.finish_mail_sync(jsonb_build_array(jsonb_build_object('address', 'pgtap-gw-new@dutchanimecommunity.nl', 'status', 'login_failed', 'message', 'AUTHENTICATIONFAILED')));

select results_eq(
	format($$ select syncing_until is null, paused_until between now() + interval '29 minutes' and now() + interval '31 minutes', last_error from public.mailboxes where id = %s $$, pg_temp.mailbox_id('new')),
	$$ values (true, true, 'AUTHENTICATIONFAILED') $$,
	'a refused sign-in pauses the mailbox for 30 minutes and keeps what the server said'
);

select public.finish_mail_sync(jsonb_build_array(jsonb_build_object('address', 'pgtap-gw-new@dutchanimecommunity.nl', 'status', 'paused', 'message', null)));

select is(
	(select last_error from public.mailboxes where id = pg_temp.mailbox_id('new')),
	'AUTHENTICATIONFAILED',
	'a run that skipped a paused mailbox keeps its error'
);

select public.finish_mail_sync(jsonb_build_array(jsonb_build_object('address', 'pgtap-gw-b@dutchanimecommunity.nl', 'status', 'error', 'message', 'The mail server does not offer MOVE')));

select results_eq(
	format($$ select last_error, paused_until is null from public.mailboxes where id = %s $$, pg_temp.mailbox_id('b')),
	$$ values ('The mail server does not offer MOVE', true) $$,
	'any other error is kept, without a pause'
);

select throws_ok(
	$$ select public.finish_mail_sync('[{"address": "pgtap-gw-b@dutchanimecommunity.nl", "status": "done", "message": null}]') $$,
	'22023',
	null,
	'a status finish_mail_sync does not know is refused'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. Who may call them
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('gw_holder');

select throws_ok(
	$$ select public.start_mail_sync(array['pgtap-gw-a@dutchanimecommunity.nl']) $$,
	'42501',
	null,
	'a member cannot claim a mailbox'
);

select throws_ok(
	format($$ select public.find_mail_sync_work(%s) $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'a member cannot read the work of mail-sync, not even of a mailbox they hold'
);

select throws_ok(
	$$ select public.finish_mail_sync('[{"address": "pgtap-gw-a@dutchanimecommunity.nl", "status": "synced", "message": null}]') $$,
	'42501',
	null,
	'a member cannot let go of a mailbox or clear its error'
);

select pg_temp.as_mail_sync();

select lives_ok(
	$$ select public.start_mail_sync(array['pgtap-gw-a@dutchanimecommunity.nl']) $$,
	'mail-sync starts a run'
);

select lives_ok(
	format($$ select public.find_mail_sync_work(%s) $$, pg_temp.mailbox_id('a')),
	'mail-sync asks what waits'
);

select lives_ok(
	$$ select public.finish_mail_sync('[{"address": "pgtap-gw-a@dutchanimecommunity.nl", "status": "synced", "message": null}]') $$,
	'mail-sync ends a run'
);

select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 5. An answer goes out at once
-- ---------------------------------------------------------------------------------------------------

select has_trigger('public', 'mail_messages', 'request_mail_sync_for_new_answer', 'a new answer asks mail-sync to run');

select has_trigger('public', 'mail_messages', 'request_mail_sync_for_resent_answer', 'an answer sent again asks mail-sync to run');

-- Without the Vault entries (this database) the request does nothing, and the answer is stored as before.
select lives_ok(
	format($$ update public.mail_messages set send_error = null where id = %s $$, pg_temp.mail_id('refused')),
	'an answer is sent again without the request getting in the way'
);

select * from finish();

rollback;
