-- pgTAP tests for who opens "Berichten" (migration give_messages_one_access_rule): that private.may_open_messages()
-- lets in the Oyabun, whoever may hold a mailbox and the web developers, and nobody else; that my_access() gives Berichten
-- by that rule; that the access table holds no Berichten cell and takes none, while the notification of a new internal
-- role still names Berichten only when the role opens it; and that whoever may open Berichten reads
-- DAC's closing and writes their own, also without a mailbox, while the contacts of the cons stay with who answers.
-- Everything runs in one transaction that is rolled back at the end; it makes its own people.

begin;

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here. Nobody holds a mailbox.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('eb000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-open-messages-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

-- Everyone can sign in except om_no_account, a yakuza whose account was removed.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7970000000000000' || person.number,
	case when person.number <= 6 then ('eb000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid end,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'om_yakuza', 'yakuza'),
		(2, 'om_head', 'head_yakuza'),
		(3, 'om_oyabun', 'oyabun'),
		(4, 'om_trial', 'trial_yakuza'),
		(5, 'om_member', 'member'),
		(6, 'om_developer', 'member'),
		(7, 'om_no_account', 'yakuza')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'om_developer';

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
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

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
	'a head yakuza who becomes web developer is told of no new module: they open Berichten already'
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
