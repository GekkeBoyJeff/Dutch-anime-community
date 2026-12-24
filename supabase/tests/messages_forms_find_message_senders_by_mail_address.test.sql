-- pgTAP tests for find_message_senders() (migration find_message_senders_by_mail_address): who may ask about an
-- address (the Oyabun for the address of a form, a holder of the mailbox or a web developer for the address of a mail,
-- nobody else and nobody signed out); that the address of the site account matches whatever its capitals and spaces,
-- and comes back as it was asked; what it gives about the member; and that an address without an account, an account
-- without a member, an account whose address is not confirmed, and a member who left the Discord server give nothing.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people, forms, mail and scans.

begin;

select plan(15);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

-- The site accounts, each confirmed as a Discord sign-in with a verified address is, but the last. The sender's and the
-- mailer's addresses have capitals; the unlinked one belongs to no member.
insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
select ('e5000000-0000-4000-8000-0000000000' || lpad(account.number::text, 2, '0'))::uuid,
	account.email,
	case when account.number <> 9 then now() end,
	'{"provider": "discord"}',
	'{}'
from (
	values
		(1, 'pgtap-senders-1@test.invalid'),
		(2, 'pgtap-senders-2@test.invalid'),
		(3, 'pgtap-senders-3@test.invalid'),
		(4, 'pgtap-senders-4@test.invalid'),
		(5, 'Sender.Name@PgTap-Senders.example'),
		(6, 'Mailer@PgTap-Senders.example'),
		(7, 'left@pgtap-senders.example'),
		(8, 'unlinked@pgtap-senders.example'),
		(9, 'unconfirmed@pgtap-senders.example')
) as account (number, email);

-- The Oyabun reads the forms, the holder holds the test mailbox, the web developer may use every mailbox, the member
-- has no Berichten. The sender wrote a form, the mailer a mail; the member who left the server and the member whose
-- address is not confirmed wrote a form too. Each has the account with their number.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, display_name, rank, in_server, joined_at)
select '7980000000000000' || person.number,
	('e5000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.display_name,
	person.rank::public.member_rank,
	person.in_server,
	person.joined_at::timestamptz
from (
	values
		(1, 'ms_oyabun', null, 'oyabun', true, null),
		(2, 'ms_holder', null, 'yakuza', true, null),
		(3, 'ms_developer', null, 'member', true, null),
		(4, 'ms_member', null, 'member', true, null),
		(5, 'ms_sender', 'Sender Name', 'member', true, '2025-03-14 18:00:00+00'),
		(6, 'ms_mailer', null, 'member', true, '2024-01-02 10:00:00+00'),
		(7, 'ms_left', null, 'member', false, '2023-05-05 10:00:00+00'),
		(9, 'ms_unconfirmed', null, 'member', true, '2023-05-05 10:00:00+00')
) as person (number, handle, display_name, rank, in_server, joined_at);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'ms_developer';

insert into public.mailboxes (address)
values ('pgtap-ms-info@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-ms-info@dutchanimecommunity.nl' and member.discord_handle = 'ms_holder';

-- The forms, as submit_form_message() stores their addresses: in lower case.
insert into public.form_messages (topic, page, name, email, subject, message)
values
	('help_mee', '/help-mee/', 'Sender Name', 'sender.name@pgtap-senders.example', 'Helpen', 'Hoi'),
	('contact', '/contact/', 'Left Name', 'left@pgtap-senders.example', 'Een vraag', 'Hoi'),
	('contact', '/contact/', 'Unlinked Name', 'unlinked@pgtap-senders.example', 'Een vraag', 'Hoi'),
	('contact', '/contact/', 'Unconfirmed Name', 'unconfirmed@pgtap-senders.example', 'Een vraag', 'Hoi'),
	('partners', '/partners/', 'Nobody Name', 'nobody@pgtap-senders.example', 'Samenwerken', 'Hoi');

-- The mail, with the address as the mail gave it.
insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name)
select id, 'Een vraag', 'MAILER@pgtap-senders.EXAMPLE', 'Mailer Name'
from public.mailboxes
where address = 'pgtap-ms-info@dutchanimecommunity.nl';

-- Two cons over, where the sender's card was scanned once each.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select slug, 'con'::public.event_kind, 'published'::public.event_status, 'Pgtap Con', now() - interval '30 days', now() - interval '29 days', 'Utrecht'
from unnest(array['pgtap-senders-first', 'pgtap-senders-second']) as slug;

insert into public.scans (event_id, member_id, scanned_at, is_first_visit)
select event.id, member.id, event.starts_at + interval '1 hour', event.slug = 'pgtap-senders-first'
from public.events as event, public.members as member
where event.slug in ('pgtap-senders-first', 'pgtap-senders-second') and member.discord_handle = 'ms_sender';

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

-- How many members the signed-in member finds behind these addresses.
create function pg_temp.found(addresses text[])
returns integer
language sql
as $$
	select count(*)::integer from public.find_message_senders(addresses);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may ask
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select throws_ok(
	$$ select * from public.find_message_senders(array['sender.name@pgtap-senders.example']) $$,
	'42501',
	null,
	'someone signed out may not ask'
);

select pg_temp.sign_in('ms_member');

select is(
	pg_temp.found(array['sender.name@pgtap-senders.example', 'mailer@pgtap-senders.example']),
	0,
	'a member without Berichten finds nobody, also behind addresses that wrote a form and a mail'
);

select pg_temp.sign_in('ms_oyabun');

select is(
	pg_temp.found(array['sender.name@pgtap-senders.example']),
	1,
	'the Oyabun finds the member behind the address of a form'
);

select is(
	pg_temp.found(array['mailer@pgtap-senders.example']),
	0,
	'but not behind a mail in a mailbox the Oyabun does not hold'
);

select pg_temp.sign_in('ms_holder');

select is(
	pg_temp.found(array['mailer@pgtap-senders.example']),
	1,
	'a holder finds the member behind the address of a mail in the mailbox'
);

select is(
	pg_temp.found(array['sender.name@pgtap-senders.example']),
	0,
	'but not behind the address of a form'
);

select pg_temp.sign_in('ms_developer');

select is(
	pg_temp.found(array['mailer@pgtap-senders.example']),
	1,
	'a web developer finds the member behind the address of a mail in any mailbox'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Which address is whose
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ms_oyabun');

select results_eq(
	$$ select address, name, handle, member_since, stand_visits from public.find_message_senders(array['  Sender.NAME@pgtap-senders.example ']) $$,
	$$ values ('  Sender.NAME@pgtap-senders.example '::text, 'Sender Name'::text, 'ms_sender'::text, '2025-03-14 18:00:00+00'::timestamptz, 2) $$,
	'the address matches whatever its capitals and spaces and comes back as it was asked, with the name in Leden, the handle, since when and how often at the stand'
);

select is(
	(select member_id from public.find_message_senders(array['sender.name@pgtap-senders.example'])),
	(select id from public.members where discord_handle = 'ms_sender'),
	'and the member, for the way to their dossier'
);

select pg_temp.sign_in('ms_holder');

select results_eq(
	$$ select name, member_since, stand_visits from public.find_message_senders(array['Mailer@PgTap-Senders.example']) $$,
	$$ values ('Name Surname 6'::text, '2024-01-02 10:00:00+00'::timestamptz, 0) $$,
	'a member without a name of their own goes by their Discord name, and was never at the stand'
);

select pg_temp.sign_in('ms_oyabun');

select is(
	pg_temp.found(array['nobody@pgtap-senders.example']),
	0,
	'an address no site account has gives nothing'
);

select is(
	pg_temp.found(array['unlinked@pgtap-senders.example']),
	0,
	'an account no member has gives nothing'
);

select is(
	pg_temp.found(array['unconfirmed@pgtap-senders.example']),
	0,
	'an account whose address is not confirmed gives nothing'
);

select is(
	pg_temp.found(array['left@pgtap-senders.example']),
	0,
	'a member who left the Discord server gives nothing'
);

select set_eq(
	$$ select address from public.find_message_senders(array['sender.name@pgtap-senders.example', 'Sender.Name@PgTap-Senders.example', 'nobody@pgtap-senders.example', 'left@pgtap-senders.example']) $$,
	$$ values ('Sender.Name@PgTap-Senders.example'::text), ('sender.name@pgtap-senders.example'::text) $$,
	'several addresses at once give a row for each address asked that has a member, as it was asked'
);

select * from finish();

rollback;
