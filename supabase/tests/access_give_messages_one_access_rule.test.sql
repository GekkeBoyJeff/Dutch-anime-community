-- pgTAP tests for who opens "Berichten" (migration give_messages_one_access_rule): that private.may_open_messages()
-- lets in the Oyabun, whoever may hold a mailbox and the web developers, and nobody else; that my_access() gives Berichten
-- by that rule; that the access table holds no Berichten cell and takes none, and the notification of a new internal
-- role does not name it; and that whoever may open Berichten reads
-- DAC's closing and writes their own, also without a mailbox, while the contacts of the cons stay with who answers.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people.

begin;
\ir test_people.psql

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here. Nobody holds a mailbox.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('om_yakuza', 'yakuza');
select pg_temp.make_member('om_head', 'head_yakuza');
select pg_temp.make_member('om_oyabun', 'oyabun');
select pg_temp.make_member('om_trial', 'trial_yakuza');
select pg_temp.make_member('om_member');
select pg_temp.make_member('om_developer', internal_role => 'web_developer');

-- A yakuza whose account was removed: a member without a row in auth.users, who cannot sign in.
insert into public.members (discord_id, discord_name, discord_handle, rank)
values ('79700000000000007', 'Name Surname 7', 'om_no_account', 'yakuza');

-- The lookups below read as the owner, whoever is signed in.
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

-- The signed-in member's access to Berichten, as the menu gets it.
create function pg_temp.messages_access()
returns text
language sql
as $$
	select access::text from public.my_access() where module = 'messages';
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may open Berichten (7)
-- ---------------------------------------------------------------------------------------------------

select ok(private.may_open_messages(pg_temp.member_id('om_yakuza')), 'a yakuza may, also without a mailbox');
select ok(private.may_open_messages(pg_temp.member_id('om_head')), 'a head yakuza may');
select ok(private.may_open_messages(pg_temp.member_id('om_oyabun')), 'the Oyabun may');
select ok(private.may_open_messages(pg_temp.member_id('om_developer')), 'a web developer below yakuza may');
select ok(not private.may_open_messages(pg_temp.member_id('om_trial')), 'a trial yakuza may not');
select ok(not private.may_open_messages(pg_temp.member_id('om_member')), 'a member may not');
select ok(not private.may_open_messages(pg_temp.member_id('om_no_account')), 'nor a yakuza whose account was removed');


-- ---------------------------------------------------------------------------------------------------
-- 2. What the menu gets (4)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('om_yakuza');
select is(pg_temp.messages_access(), 'edit', 'my_access() gives a yakuza without a mailbox Berichten');

select pg_temp.sign_in('om_developer');
select is(pg_temp.messages_access(), 'edit', 'and a web developer below yakuza');

select pg_temp.sign_in('om_trial');
select is(pg_temp.messages_access(), 'none', 'but not a trial yakuza');

select pg_temp.sign_in('om_member');
select is(pg_temp.messages_access(), 'none', 'nor a member');
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 3. No Berichten cells (3)
-- ---------------------------------------------------------------------------------------------------

select is((select count(*)::int from public.module_access where module = 'messages'), 0, 'the access table holds no Berichten cell');
select throws_ok(
	$$ insert into public.module_access (rank, module, access) values ('member', 'messages', 'edit') $$,
	'23514',
	null,
	'and takes none'
);

select pg_temp.sign_in('om_oyabun');
insert into public.member_internal_roles (member_id, internal_role) values (pg_temp.member_id('om_head'), 'web_developer');
select pg_temp.sign_out();
select is(
	(
		select notification.body
		from public.notifications as notification
		where notification.member_id = pg_temp.member_id('om_head') and notification.kind = 'internal_roles'
	),
	'Name gaf je de rol Web-developer.',
	'a head yakuza who becomes web developer is told of no new module'
);


-- ---------------------------------------------------------------------------------------------------
-- 4. The closings, and what stays with who answers (6)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('om_yakuza');
select isnt_empty(
	$$ select 1 from public.mail_closings where member_id is null $$,
	'a yakuza without a mailbox reads DAC''s closing'
);
select lives_ok(
	format($$ insert into public.mail_closings (member_id, body) values (%s, '<p>Groet,<br>{name}</p>') $$, pg_temp.member_id('om_yakuza')),
	'writes their own'
);
update public.mail_closings set body = '<p>Tot later,<br>{name}</p>' where member_id = pg_temp.member_id('om_yakuza');
select is(pg_temp.own_closing('om_yakuza'), '<p>Tot later,<br>{name}</p>', 'and changes it');
select ok(not private.can_answer_mail(), 'but answers nothing, so reads no contacts of the cons');

select pg_temp.sign_in('om_trial');
select is_empty($$ select 1 from public.mail_closings $$, 'a trial yakuza reads no closing');
select throws_ok(
	format($$ insert into public.mail_closings (member_id, body) values (%s, '<p>Groet</p>') $$, pg_temp.member_id('om_trial')),
	'42501',
	null,
	'and writes none'
);
select pg_temp.sign_out();

select * from finish();

rollback;
