-- pgTAP tests for the migration add_convention_mail: which conversations convention_mail() counts as a convention's mail
-- (by an address, by a domain, by a contact's e-mail; not another or a lookalike domain, not another convention's, nor a
-- conversation with only an answer), what a holder of the mailbox gets beside the subject, what the rest of who may
-- change Cons gets, that a member with only read access to Cons or none gets nothing; who reads and changes a
-- convention's mail addresses, their check and their limit; and who may call the functions. Everything runs in one
-- transaction that is rolled back at the end; it makes its own people, mailboxes, conventions and mail.

begin;

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- Test people, mailboxes, a convention and its mail, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e4000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-convention-mail-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

-- The head yakuza may change Cons and holds the mailbox info; the event manager may change Cons but may hold no
-- mailbox; the yakuza holds info too, but has no Cons; the reader only reads Cons (through the treasurer role, whose
-- Cons cell is set to read here).
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7300000000000000' || person.number,
	('e4000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'cm_head', 'head_yakuza'),
		(2, 'cm_manager', 'event_manager'),
		(3, 'cm_yakuza', 'yakuza'),
		(4, 'cm_reader', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer' from public.members where discord_handle = 'cm_reader';

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

insert into public.mailboxes (address)
values ('pgtap-cm-info@dutchanimecommunity.nl'), ('pgtap-cm-cons@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
cross join public.members as member
where mailbox.address = 'pgtap-cm-info@dutchanimecommunity.nl' and member.discord_handle in ('cm_head', 'cm_yakuza');

-- Its mail comes from a whole domain and one address, and from the e-mail of a contact typed with capitals.
insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Pgtap Mail Con', 'PMC', true, false, 'Utrecht');

insert into public.convention_mail_addresses (convention_id, address)
select convention.id, entry
from public.conventions as convention, unnest(array['@pgtap-con.example', 'pers@pgtap-partner.example']) as entry
where convention.name = 'Pgtap Mail Con';

insert into public.convention_contacts (convention_id, name, role, email)
select id, 'Name Surname', 'Facturen', 'Facturen@PgTap-Other.example'
from public.conventions
where name = 'Pgtap Mail Con';

-- A second convention with a domain and a contact of its own, whose mail must stay out of the first one's list, and the
-- other way round.
insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Pgtap Second Con', 'PSC', false, true, 'Den Haag');

insert into public.convention_mail_addresses (convention_id, address)
select id, '@pgtap-second.example'
from public.conventions
where name = 'Pgtap Second Con';

insert into public.convention_contacts (convention_id, name, role, email)
select id, 'Other Name', 'Programma', 'office@pgtap-elsewhere.example'
from public.conventions
where name = 'Pgtap Second Con';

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

-- Stores a mail that came in, the way mail-sync does (as service_role); the database puts it in its conversation.
create function pg_temp.receive(
	mailbox_name text,
	mail_message_id text,
	sender text,
	mail_subject text,
	mail_body text,
	received_at timestamptz,
	answered_message_id text default null
)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
	set local role service_role;
	insert into public.mail_messages (direction, mailbox_id, message_id, in_reply_to, from_address, to_address, subject, body, sent_or_received_at)
	select 'in', mailbox.id, mail_message_id, answered_message_id, sender, mailbox.address, mail_subject, mail_body, received_at
	from public.mailboxes as mailbox
	where mailbox.address = 'pgtap-cm-' || mailbox_name || '@dutchanimecommunity.nl';
	perform pg_temp.sign_out();
end;
$$;

create function pg_temp.convention_id()
returns bigint
language sql
security definer
as $$
	select id from public.conventions where name = 'Pgtap Mail Con';
$$;

create function pg_temp.second_convention_id()
returns bigint
language sql
security definer
as $$
	select id from public.conventions where name = 'Pgtap Second Con';
$$;

-- The domain, newest: a first mail and its answer in one conversation, whose spaces and line breaks the preview folds.
select pg_temp.receive('info', '<cm-1@pgtap.invalid>', 'name@pgtap-con.example', 'Standhuur', 'Eerste mail', now() - interval '2 hours');
select pg_temp.receive('info', '<cm-2@pgtap.invalid>', 'name@pgtap-con.example', 'Re: Standhuur', E'Ja,   vrijdag\n  vanaf 14:00. ', now() - interval '1 hour', '<cm-1@pgtap.invalid>');
-- The one address, in the mailbox nobody here holds; its long text is cut short.
select pg_temp.receive('cons', '<cm-3@pgtap.invalid>', 'pers@pgtap-partner.example', 'Panels', repeat('Panels in de zomer. ', 20), now() - interval '1 day');
-- The contact's e-mail.
select pg_temp.receive('info', '<cm-4@pgtap.invalid>', 'facturen@pgtap-other.example', 'Factuur', 'In de bijlage de factuur.', now() - interval '2 days');
-- Another domain, a lookalike of the con's domain, and another address of the partner: none of them the con's.
select pg_temp.receive('info', '<cm-5@pgtap.invalid>', 'name@other.example', 'Iets anders', 'Hoi', now() - interval '3 hours');
select pg_temp.receive('info', '<cm-6@pgtap.invalid>', 'name@notpgtap-con.example', 'Lijkt erop', 'Hoi', now() - interval '3 hours');
select pg_temp.receive('info', '<cm-7@pgtap.invalid>', 'info@pgtap-partner.example', 'Ander adres', 'Hoi', now() - interval '3 hours');
-- The second convention's domain and contact, newest of all.
select pg_temp.receive('info', '<cm-8@pgtap.invalid>', 'name@pgtap-second.example', 'Cosplay', 'Hoi', now() - interval '20 minutes');
select pg_temp.receive('info', '<cm-9@pgtap.invalid>', 'office@pgtap-elsewhere.example', 'Programma', 'Hoi', now() - interval '10 minutes');

-- A conversation that holds only an answer to a form, from someone at the con's domain.
with conversation as (
	insert into public.mail_conversations (mailbox_id, subject, contact_address)
	select id, 'Je bericht aan Dutch Anime Community', 'form@pgtap-con.example'
	from public.mailboxes
	where address = 'pgtap-cm-info@dutchanimecommunity.nl'
	returning id, mailbox_id
)
insert into public.mail_messages (direction, mailbox_id, conversation_id, from_address, to_address, subject, body)
select 'out', mailbox_id, id, 'pgtap-cm-info@dutchanimecommunity.nl', 'form@pgtap-con.example', 'Je bericht aan Dutch Anime Community', 'Bedankt!'
from conversation;


-- ---------------------------------------------------------------------------------------------------
-- Which conversations are the convention's mail (2)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cm_head');
select results_eq(
	$$ select contact_address, mailbox_name from public.convention_mail(pg_temp.convention_id()) $$,
	$$ values
		('name@pgtap-con.example', 'pgtap-cm-info'),
		('pers@pgtap-partner.example', 'pgtap-cm-cons'),
		('facturen@pgtap-other.example', 'pgtap-cm-info') $$,
	'the mail of the con''s domain, of its address and of a contact''s e-mail whatever its capitals, newest first, with the name of its mailbox; not another or a lookalike domain, another address of the same domain, the domain or a contact of another convention, or a conversation with only an answer to a form'
);
select results_eq(
	$$ select contact_address from public.convention_mail(pg_temp.second_convention_id()) $$,
	$$ values ('office@pgtap-elsewhere.example'), ('name@pgtap-second.example') $$,
	'another convention gets only the mail of its own contact and domain, none of the first one''s'
);


-- ---------------------------------------------------------------------------------------------------
-- A holder of the mailbox (4)
-- ---------------------------------------------------------------------------------------------------

select is(
	(select preview from public.convention_mail(pg_temp.convention_id()) where contact_address = 'name@pgtap-con.example'),
	'Ja, vrijdag vanaf 14:00.',
	'who holds the mailbox gets the start of the newest mail of the conversation, on one line'
);
select is(
	(select can_open from public.convention_mail(pg_temp.convention_id()) where contact_address = 'name@pgtap-con.example'),
	true,
	'and may open it'
);
select is(
	(select subject from public.convention_mail(pg_temp.convention_id()) where contact_address = 'name@pgtap-con.example'),
	'Standhuur',
	'the subject is the conversation''s, from its first mail'
);
select results_eq(
	$$ select preview is null, can_open from public.convention_mail(pg_temp.convention_id()) where mailbox_name = 'pgtap-cm-cons' $$,
	$$ values (true, false) $$,
	'of a mailbox they do not hold, a holder of another one gets no text and may not open it'
);


-- ---------------------------------------------------------------------------------------------------
-- Cons without the mailbox, only read access to Cons, and a holder without Cons (3)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cm_manager');
select results_eq(
	$$ select contact_address, subject, preview, can_open from public.convention_mail(pg_temp.convention_id()) $$,
	$$ values
		('name@pgtap-con.example', 'Standhuur', null::text, false),
		('pers@pgtap-partner.example', 'Panels', null::text, false),
		('facturen@pgtap-other.example', 'Factuur', null::text, false) $$,
	'who may change Cons without the mailbox gets who it is with and the subject, but no text, and may open none'
);

select pg_temp.sign_in('cm_reader');
select is_empty(
	$$ select * from public.convention_mail(pg_temp.convention_id()) $$,
	'read access to Cons gives no mail: who it is with is contact data, only for who may change Cons'
);

select pg_temp.sign_in('cm_yakuza');
select is_empty(
	$$ select * from public.convention_mail(pg_temp.convention_id()) $$,
	'without Cons nobody gets a convention''s mail, also not who holds the mailbox'
);


-- ---------------------------------------------------------------------------------------------------
-- How long the text is (1)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
cross join public.members as member
where mailbox.address = 'pgtap-cm-cons@dutchanimecommunity.nl' and member.discord_handle = 'cm_head';

select pg_temp.sign_in('cm_head');
select is(
	(select char_length(preview) from public.convention_mail(pg_temp.convention_id()) where mailbox_name = 'pgtap-cm-cons'),
	140,
	'a long mail is cut to its first 140 characters'
);


-- ---------------------------------------------------------------------------------------------------
-- The mail addresses of a convention (9)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cm_reader');
select is_empty(
	$$ select * from public.convention_mail_addresses $$,
	'read access to Cons reads no mail addresses of a convention'
);
select throws_ok(
	format('select public.set_convention_mail_addresses(%s, array[''@pgtap-reader.example''])', pg_temp.convention_id()),
	'42501',
	null,
	'and adds none'
);
select lives_ok(
	format('select public.set_convention_mail_addresses(%s, ''{}'')', pg_temp.convention_id()),
	'emptying the list runs, but removes nothing it cannot read'
);

select pg_temp.sign_in('cm_manager');
select results_eq(
	format('select address from public.convention_mail_addresses where convention_id = %s order by address', pg_temp.convention_id()),
	$$ values ('@pgtap-con.example'), ('pers@pgtap-partner.example') $$,
	'who may change Cons reads them, both still there after the reader emptied the list'
);
select lives_ok(
	format('select public.set_convention_mail_addresses(%s, array[''@pgtap-con.example'', ''@pgtap-new.example'', ''@pgtap-new.example''])', pg_temp.convention_id()),
	'and sets them all at once'
);
select results_eq(
	format('select address from public.convention_mail_addresses where convention_id = %s order by address', pg_temp.convention_id()),
	$$ values ('@pgtap-con.example'), ('@pgtap-new.example') $$,
	'the address left out goes, the new one comes once, and the one kept stays'
);
select throws_ok(
	format('select public.set_convention_mail_addresses(%s, array[''@pgtap-con.example'', ''pgtap-con.example'', ''Pers@pgtap-con.example''])', pg_temp.convention_id()),
	'23514',
	null,
	'an entry is an address or a whole domain with an @, in lower case'
);
select throws_ok(
	format(
		'select public.set_convention_mail_addresses(%s, array(select ''name'' || number || ''@pgtap-con.example'' from generate_series(1, 21) as number))',
		pg_temp.convention_id()
	),
	'23514',
	null,
	'a convention has at most 20 addresses'
);
select results_eq(
	format('select address from public.convention_mail_addresses where convention_id = %s order by address', pg_temp.convention_id()),
	$$ values ('@pgtap-con.example'), ('@pgtap-new.example') $$,
	'a refused list leaves the addresses as they were'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call them (1)
-- ---------------------------------------------------------------------------------------------------

reset role;

select results_eq(
	$$
		select role,
			has_function_privilege(role, 'public.convention_mail(bigint)', 'execute'),
			has_function_privilege(role, 'public.set_convention_mail_addresses(bigint, text[])', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false) $$,
	'only a signed-in member calls convention_mail and set_convention_mail_addresses'
);

select * from finish();

rollback;
