-- pgTAP tests for copies and a new mail (migration add_mail_copies_and_new_mail): an answer keeps its Aan, Cc and Bcc
-- as typed, cleaned, and refuses an address that is none; only who may use a mailbox writes a new mail from it;
-- mail-sync gets the copies to send; and a delivery report about a copy counts. Everything runs in one transaction that
-- is rolled back at the end; it makes its own people, mailbox and mail.

begin;

select plan(18);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a mailbox and mail, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('eb000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-copies-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7970000000000000' || person.number,
	('eb000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'mc_holder', 'yakuza'),
		(2, 'mc_developer', 'member'),
		(3, 'mc_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'mc_developer';

-- mc_holder holds mailbox a; mc_developer holds none but uses every mailbox.
insert into public.mailboxes (address)
values ('pgtap-mc-a@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox, public.members as member
where mailbox.address = 'pgtap-mc-a@dutchanimecommunity.nl' and member.discord_handle = 'mc_holder';

-- A mail that came in, with a Cc line.
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, cc_addresses, subject, body)
select 'in', id, '<in@pgtap.invalid>', 'mark@jaarbeurs.invalid', address, '{planning@jaarbeurs.invalid}', 'Standhuur', 'Hoi'
from public.mailboxes
where address = 'pgtap-mc-a@dutchanimecommunity.nl';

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

-- The lookups below read as the owner, whoever is signed in.
create function pg_temp.mailbox_id()
returns bigint
language sql
security definer
as $$
	select id from public.mailboxes where address = 'pgtap-mc-a@dutchanimecommunity.nl';
$$;

create function pg_temp.conversation_id()
returns bigint
language sql
security definer
as $$
	select conversation_id from public.mail_messages where message_id = '<in@pgtap.invalid>';
$$;

create function pg_temp.mail(mail_id bigint)
returns table (to_address text, cc_addresses text[], bcc_addresses text[])
language sql
security definer
as $$
	select to_address, cc_addresses, bcc_addresses from public.mail_messages where id = mail_id;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. A mail that came in
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select cc_addresses from public.mail_messages where message_id = '<in@pgtap.invalid>' $$,
	$$ values ('{planning@jaarbeurs.invalid}'::text[]) $$,
	'a mail that came in keeps its Cc line'
);

select throws_ok(
	format($$ insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, bcc_addresses, subject, body) values ('in', %s, '<bcc@pgtap.invalid>', 'a@b.invalid', 'c@d.invalid', '{e@f.invalid}', 'x', 'y') $$, pg_temp.mailbox_id()),
	'23514',
	null,
	'a mail that came in has no Bcc'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Answering with copies
-- ---------------------------------------------------------------------------------------------------

-- The answers and the new mail this test writes, by what they are for: the id of each mail.
create temporary table answers (kind text, id bigint);
grant all on answers to authenticated;

select pg_temp.sign_in('mc_holder');

insert into answers
select 'copies', public.reply_to_message(
	conversation_id => pg_temp.conversation_id(),
	body => 'Top, dank je!',
	cc_addresses => array[' Planning@Jaarbeurs.invalid', 'planning@jaarbeurs.invalid', ''],
	bcc_addresses => array['bram@example.invalid']
);

select results_eq(
	$$ select * from pg_temp.mail((select id from answers where kind = 'copies')) $$,
	$$ values ('mark@jaarbeurs.invalid', '{planning@jaarbeurs.invalid}'::text[], '{bram@example.invalid}'::text[]) $$,
	'an answer goes to the conversation''s contact, with its copies in lower case and each once'
);

insert into answers
select 'other', public.reply_to_message(
	conversation_id => pg_temp.conversation_id(),
	body => 'Voor de planning',
	to_address => ' Planning@Jaarbeurs.invalid '
);

select results_eq(
	$$ select to_address from pg_temp.mail((select id from answers where kind = 'other')) $$,
	$$ values ('planning@jaarbeurs.invalid') $$,
	'an answer can go to another address than the conversation''s contact'
);

select throws_ok(
	format($$ select public.reply_to_message(conversation_id => %s, body => 'x', cc_addresses => array['geen adres']) $$, pg_temp.conversation_id()),
	'22023',
	null,
	'a Cc that is no mail address is refused'
);

select throws_ok(
	format($$ select public.reply_to_message(conversation_id => %s, body => 'x', to_address => 'geen adres') $$, pg_temp.conversation_id()),
	'22023',
	null,
	'an Aan that is no mail address is refused'
);

select throws_ok(
	format(
		$$ select public.reply_to_message(conversation_id => %s, body => 'x', bcc_addresses => (select array_agg('n' || number || '@example.invalid') from generate_series(1, 21) as number)) $$,
		pg_temp.conversation_id()
	),
	'22023',
	null,
	'an answer has at most 20 copies of a kind'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. A new mail
-- ---------------------------------------------------------------------------------------------------

-- send_new_mail returns the new conversation; its one mail is looked up in the next statement, which sees it.
insert into answers
select 'new', public.send_new_mail(
	target_mailbox_id => pg_temp.mailbox_id(),
	to_address => 'Info@Animecon.invalid',
	subject => ' Vrijwilligers voor onze stand ',
	body => 'Hoi Animecon',
	cc_addresses => array['lisa@example.invalid', 'anne@example.invalid']
);

update answers
set id = (select mail.id from public.mail_messages as mail where mail.conversation_id = answers.id)
where kind = 'new';

select pg_temp.sign_out();

select results_eq(
	$$ select conversation.mailbox_id, conversation.subject, conversation.contact_address
	   from public.mail_conversations as conversation
	   join public.mail_messages as mail on mail.conversation_id = conversation.id
	   where mail.id = (select id from answers where kind = 'new') $$,
	format($$ values (%s::bigint, 'Vrijwilligers voor onze stand', 'info@animecon.invalid') $$, pg_temp.mailbox_id()),
	'a new mail starts a conversation in the mailbox, with its subject and address'
);

select results_eq(
	$$ select direction::text, from_address, to_address, cc_addresses, sent_at is null, sent_by = (select id from public.members where discord_handle = 'mc_holder')
	   from public.mail_messages where id = (select id from answers where kind = 'new') $$,
	$$ values ('out', 'pgtap-mc-a@dutchanimecommunity.nl', 'info@animecon.invalid', '{lisa@example.invalid,anne@example.invalid}'::text[], true, true) $$,
	'its one mail goes out from the mailbox, with its copies in the order typed, written by whoever wrote it, waiting for mail-sync'
);

-- What mail-sync gets for one answer or new mail to send.
create function pg_temp.work_for(kind text)
returns table (cc jsonb, bcc jsonb)
language sql
as $$
	select answer -> 'cc_addresses', answer -> 'bcc_addresses'
	from jsonb_array_elements(public.find_mail_sync_work(pg_temp.mailbox_id()) -> 'answers_to_send') as answer
	where (answer ->> 'id')::bigint = (select answers.id from answers where answers.kind = work_for.kind);
$$;

select results_eq(
	$$ select * from pg_temp.work_for('copies') $$,
	$$ values ('["planning@jaarbeurs.invalid"]'::jsonb, '["bram@example.invalid"]'::jsonb) $$,
	'mail-sync gets the copies and hidden copies of an answer to send'
);

select results_eq(
	$$ select * from pg_temp.work_for('new') $$,
	$$ values ('["lisa@example.invalid", "anne@example.invalid"]'::jsonb, '[]'::jsonb) $$,
	'and of a new mail'
);

select pg_temp.sign_in('mc_holder');

select throws_ok(
	format($$ select public.send_new_mail(target_mailbox_id => %s, to_address => 'a@b.invalid', subject => '  ', body => 'x') $$, pg_temp.mailbox_id()),
	'22023',
	null,
	'a new mail needs a subject'
);

select throws_ok(
	format($$ select public.send_new_mail(target_mailbox_id => %s, to_address => 'geen adres', subject => 'x', body => 'x') $$, pg_temp.mailbox_id()),
	'22023',
	null,
	'a new mail needs a mail address to go to'
);

select pg_temp.sign_in('mc_developer');

select lives_ok(
	format($$ select public.send_new_mail(target_mailbox_id => %s, to_address => 'a@b.invalid', subject => 'x', body => 'x') $$, pg_temp.mailbox_id()),
	'a web developer, who uses every mailbox, writes a new mail from one they do not hold'
);

select lives_ok(
	format($$ select public.reply_to_message(conversation_id => %s, body => 'x', cc_addresses => array['a@b.invalid']) $$, pg_temp.conversation_id()),
	'and answers its mail, with copies'
);

select pg_temp.sign_in('mc_member');

select throws_ok(
	format($$ select public.send_new_mail(target_mailbox_id => %s, to_address => 'a@b.invalid', subject => 'x', body => 'x') $$, pg_temp.mailbox_id()),
	'42501',
	null,
	'a member writes no new mail from a mailbox'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. A delivery report about a copy
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();

update public.mail_messages set message_id = '<copies@dutchanimecommunity.nl>', sent_at = now() where id = (select id from answers where kind = 'copies');

select is(
	public.report_mail_delivery(pg_temp.mailbox_id(), '<copies@dutchanimecommunity.nl>', 'Bram@Example.invalid', 'failed', '550 User unknown'),
	true,
	'a report about a hidden copy of an answer counts'
);

select is(
	(select count(*)::integer from public.notifications where title = 'Antwoord niet bezorgd aan bram@example.invalid'),
	1,
	'and the notification names the address it could not reach'
);

select * from finish();

rollback;
