-- pgTAP tests for the Content-ID of a part of a mail: mail-sync stores it, whoever may use the mailbox reads it and
-- nobody else, and an empty or overlong one is refused.

begin;
\ir test_people.psql

select plan(5);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a mailbox and a mail with a picture, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('ci_holder', 'yakuza');
select pg_temp.make_member('ci_other', 'yakuza');

insert into public.mailboxes (address)
values ('pgtap-ci@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-ci@dutchanimecommunity.nl' and member.discord_handle = 'ci_holder';

-- The mail of the test, read as the owner, whoever is signed in.
create function pg_temp.mail_id()
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where message_id = '<ci-1@pgtap.invalid>';
$$;

select pg_temp.as_service();
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, from_name, to_address, subject, body, html)
select 'in', id, '<ci-1@pgtap.invalid>', 'organisatie@pgtap.invalid', 'Organisatie', address, 'Standplaats', 'Hoi',
	'<p>Hoi</p><img src="cid:logo.png@pgtap.invalid" alt="Logo">'
from public.mailboxes
where address = 'pgtap-ci@dutchanimecommunity.nl';


-- ---------------------------------------------------------------------------------------------------
-- 1. mail-sync stores it (1)
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	format($$ insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part, content_id) values (%s, 'logo.png', 'image/png', 2400, '2', 'logo.png@pgtap.invalid') $$, pg_temp.mail_id()),
	'mail-sync stores a picture of the text with its Content-ID'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Who reads it (2)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ci_holder');

select results_eq(
	$$ select file_name, content_id from public.mail_attachments $$,
	$$ values ('logo.png', 'logo.png@pgtap.invalid') $$,
	'whoever may use the mailbox reads the Content-ID of a part of its mail'
);

select pg_temp.sign_in('ci_other');

select is(
	(select count(*) from public.mail_attachments),
	0::bigint,
	'someone who may not use the mailbox reads no part of its mail'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. What it may be (2)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_service();

select throws_ok(
	format($$ insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part, content_id) values (%s, 'leeg.png', 'image/png', 1, '3', '') $$, pg_temp.mail_id()),
	'23514',
	null,
	'an empty Content-ID is refused'
);

select throws_ok(
	format($$ insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part, content_id) values (%s, 'lang.png', 'image/png', 1, '3', %L) $$, pg_temp.mail_id(), repeat('a', 999)),
	'23514',
	null,
	'a Content-ID longer than a header line is refused'
);

select pg_temp.sign_out();

select * from finish();

rollback;
