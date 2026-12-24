-- pgTAP tests for the Content-ID of a part of a mail (migration add_content_id_to_mail_attachments): that mail-sync stores
-- it with the part, that whoever may use the mailbox reads it under the policy that was already there and anyone else
-- reads no part at all, and that an empty or overlong Content-ID is refused. Everything runs in one transaction that is
-- rolled back at the end; it makes its own people, mailbox and mail.

begin;

select plan(5);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a mailbox and a mail with a picture, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ec000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-content-id-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('79800000000000001', 'ec000000-0000-4000-8000-000000000001', 'Name Surname 1', 'ci_holder', 'yakuza'),
	('79800000000000002', 'ec000000-0000-4000-8000-000000000002', 'Name Surname 2', 'ci_other', 'yakuza');

insert into public.mailboxes (address)
values ('pgtap-ci@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-ci@dutchanimecommunity.nl' and member.discord_handle = 'ci_holder';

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

-- mail-sync, with the secret key.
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

-- The mail of the test, read as the owner, whoever is signed in.
create function pg_temp.mail_id()
returns bigint
language sql
security definer
as $$
	select id from public.mail_messages where message_id = '<ci-1@pgtap.invalid>';
$$;

select pg_temp.as_mail_sync();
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

select pg_temp.as_mail_sync();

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
