-- pgTAP tests for several holders per mailbox (migration give_mailboxes_several_holders): that every holder reads and
-- answers the mailbox's mail and hears about new mail, and a member with Berichten who holds no mailbox does not; that a
-- mailbox without a holder, or whose holders lost their access or deleted their account, tells the web developers; that only a web developer
-- sets the holders, only through set_mailbox_holders() and only to members who may hold a mailbox; that the site's forms
-- stay with the Oyabun; and that who may hold a mailbox follows the rank (yakuza and higher), not the Berichten cell of
-- the access table (migration let_yakuza_hold_mailboxes). Everything runs
-- in one transaction that is rolled back at the end; it makes its own people, mailboxes and mail.

begin;

select plan(49);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ea000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-holders-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 8) as number;

-- Everyone can sign in except gh_no_account, a yakuza whose account was removed.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7940000000000000' || person.number,
	case when person.number <= 8 then ('ea000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid end,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'gh_yakuza', 'yakuza'),
		(2, 'gh_head', 'head_yakuza'),
		(3, 'gh_other_yakuza', 'yakuza'),
		(4, 'gh_developer', 'member'),
		(5, 'gh_oyabun', 'oyabun'),
		(6, 'gh_member', 'member'),
		(7, 'gh_trial', 'trial_yakuza'),
		(8, 'gh_event_manager', 'event_manager'),
		(9, 'gh_no_account', 'yakuza')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'gh_developer';

-- One of them has a Discord photo, which the list of who may hold a mailbox gives with their rank.
update public.members set discord_avatar_url = 'https://pgtap.invalid/gh-yakuza.webp' where discord_handle = 'gh_yakuza';

-- Mailbox a has two holders, b has none, and c only one whose account was removed.
insert into public.mailboxes (address)
values
	('pgtap-gh-a@dutchanimecommunity.nl'),
	('pgtap-gh-b@dutchanimecommunity.nl'),
	('pgtap-gh-c@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
cross join public.members as member
where (mailbox.address = 'pgtap-gh-a@dutchanimecommunity.nl' and member.discord_handle in ('gh_yakuza', 'gh_head'))
	or (mailbox.address = 'pgtap-gh-c@dutchanimecommunity.nl' and member.discord_handle = 'gh_no_account');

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

-- The lookups below read as the owner, whoever is signed in. A mailbox goes by the letter in its address.
create function pg_temp.mailbox_id(letter text)
returns bigint
language sql
security definer
as $$
	select id from public.mailboxes where address = 'pgtap-gh-' || letter || '@dutchanimecommunity.nl';
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.handle(target_member_id bigint)
returns text
language sql
security definer
as $$
	select discord_handle from public.members where id = target_member_id;
$$;

create function pg_temp.form_id(form_email text)
returns bigint
language sql
security definer
as $$
	select id from public.form_messages where email = form_email;
$$;

create function pg_temp.conversation_id(mail_message_id text)
returns bigint
language sql
security definer
as $$
	select conversation_id from public.mail_messages where message_id = mail_message_id;
$$;

-- Who holds a mailbox, in alphabetical order.
create function pg_temp.holders(letter text)
returns text
language sql
security definer
as $$
	select coalesce(string_agg(member.discord_handle, ', ' order by member.discord_handle), 'nobody')
	from public.mailbox_holders as holder
	join public.members as member on member.id = holder.member_id
	where holder.mailbox_id = pg_temp.mailbox_id(letter);
$$;

-- Which test people got a notification about the mail with this subject, in alphabetical order.
create function pg_temp.notified(mail_subject text)
returns text
language sql
security definer
as $$
	select coalesce(string_agg(member.discord_handle, ', ' order by member.discord_handle), 'nobody')
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where notification.body like '% · ' || mail_subject and member.discord_handle like 'gh\_%';
$$;

-- Which test people may hold a mailbox, in alphabetical order.
create function pg_temp.may_hold()
returns text
language sql
security definer
as $$
	select string_agg(discord_handle, ', ' order by discord_handle)
	from public.members
	where discord_handle like 'gh\_%' and private.may_hold_mailbox(id);
$$;

-- Stores a mail that came in, the way mail-sync does.
create function pg_temp.receive(letter text, mail_message_id text, mail_subject text)
returns void
language plpgsql
as $$
begin
	perform pg_temp.as_mail_sync();
	insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
	values ('in', pg_temp.mailbox_id(letter), mail_message_id, 'klant@pgtap.invalid', 'pgtap-gh-' || letter || '@dutchanimecommunity.nl', mail_subject, 'Hoi');
	perform pg_temp.sign_out();
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may hold a mailbox (2)
-- ---------------------------------------------------------------------------------------------------

select is(
	pg_temp.may_hold(),
	'gh_head, gh_other_yakuza, gh_oyabun, gh_yakuza',
	'whoever can sign in and is yakuza or higher may hold a mailbox, not a web developer below yakuza, a trial yakuza, an event manager, a member or a yakuza whose account was removed'
);

select pg_temp.sign_in('gh_developer');
select results_eq(
	$$ select pg_temp.handle(id), name, avatar_url, rank::text from public.list_mailbox_holders() where pg_temp.handle(id) like 'gh\_%' order by 1 $$,
	$$ values
		('gh_head', 'Name Surname 2', null::text, 'head_yakuza'),
		('gh_other_yakuza', 'Name Surname 3', null, 'yakuza'),
		('gh_oyabun', 'Name Surname 5', null, 'oyabun'),
		('gh_yakuza', 'Name Surname 1', 'https://pgtap.invalid/gh-yakuza.webp', 'yakuza') $$,
	'a web developer lists them to choose from, each with their name, Discord photo and rank in their own column'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 2. Two holders read, answer and hear; a member with Berichten who holds nothing does not (13)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.receive('a', '<gh-1@pgtap.invalid>', 'Voor allebei');

select is(pg_temp.notified('Voor allebei'), 'gh_head, gh_yakuza', 'every holder hears about a new mail');

select pg_temp.sign_in('gh_yakuza');
select results_eq(
	$$ select address from public.mailboxes where address like 'pgtap-gh-%' $$,
	$$ values ('pgtap-gh-a@dutchanimecommunity.nl') $$,
	'the first holder reads the mailbox'
);
select is(
	(select count(*) from public.mail_messages where message_id = '<gh-1@pgtap.invalid>'),
	1::bigint,
	'and its mail'
);

select pg_temp.sign_in('gh_head');
select results_eq(
	$$ select address from public.mailboxes where address like 'pgtap-gh-%' $$,
	$$ values ('pgtap-gh-a@dutchanimecommunity.nl') $$,
	'the second holder reads the same mailbox'
);
select is(
	(select count(*) from public.mail_conversations where id = pg_temp.conversation_id('<gh-1@pgtap.invalid>')),
	1::bigint,
	'and its conversations'
);
select lives_ok(
	format($$ select public.reply_to_message(null, %s, 'Ik pak hem op.') $$, pg_temp.conversation_id('<gh-1@pgtap.invalid>')),
	'and answers it'
);

select pg_temp.sign_in('gh_other_yakuza');
select is(
	(select count(*) from public.mailboxes where address like 'pgtap-gh-%'),
	0::bigint,
	'a yakuza with Berichten who holds no mailbox reads none'
);
select is(
	(select count(*) from public.mail_messages where message_id = '<gh-1@pgtap.invalid>'),
	0::bigint,
	'nor its mail'
);
select throws_ok(
	format($$ select public.reply_to_message(null, %s, 'Hoi') $$, pg_temp.conversation_id('<gh-1@pgtap.invalid>')),
	'42501',
	null,
	'nor answers it'
);
select pg_temp.sign_out();

select pg_temp.receive('b', '<gh-2@pgtap.invalid>', 'Voor niemand');
select is(pg_temp.notified('Voor niemand'), 'gh_developer', 'a mailbox without a holder tells the web developers');

select pg_temp.receive('c', '<gh-5@pgtap.invalid>', 'Account weg');
select is(pg_temp.notified('Account weg'), 'gh_developer', 'a mailbox whose only holder deleted their account tells the web developers');

update public.members set rank = 'member' where discord_handle = 'gh_yakuza';
select pg_temp.receive('a', '<gh-3@pgtap.invalid>', 'Na het zakken');
select is(pg_temp.notified('Na het zakken'), 'gh_head', 'a holder who lost their access hears nothing; the other holder still does');

update public.members set rank = 'trial_yakuza' where discord_handle = 'gh_head';
select pg_temp.receive('a', '<gh-4@pgtap.invalid>', 'Allebei gezakt');
select is(pg_temp.notified('Allebei gezakt'), 'gh_developer', 'when no holder has access any more, the web developers hear it');

update public.members set rank = 'yakuza' where discord_handle = 'gh_yakuza';
update public.members set rank = 'head_yakuza' where discord_handle = 'gh_head';


-- ---------------------------------------------------------------------------------------------------
-- 3. Setting the holders (20)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('gh_developer');
select results_eq(
	format($$ select member_id from public.mailbox_holders where mailbox_id = %s order by member_id $$, pg_temp.mailbox_id('a')),
	format($$ values (%s::bigint), (%s::bigint) $$, pg_temp.member_id('gh_yakuza'), pg_temp.member_id('gh_head')),
	'a web developer reads who holds each mailbox'
);

select lives_ok(
	format(
		$$ select public.set_mailbox_holders(%s, array[%s, %s, %s]::bigint[]) $$,
		pg_temp.mailbox_id('b'), pg_temp.member_id('gh_oyabun'), pg_temp.member_id('gh_other_yakuza'), pg_temp.member_id('gh_oyabun')
	),
	'a web developer gives a mailbox to several members at once'
);
select is(pg_temp.holders('b'), 'gh_other_yakuza, gh_oyabun', 'each once');

select lives_ok(
	format($$ select public.set_mailbox_holders(%s, array[%s]::bigint[]) $$, pg_temp.mailbox_id('b'), pg_temp.member_id('gh_oyabun')),
	'a web developer takes one holder off'
);
select is(pg_temp.holders('b'), 'gh_oyabun', 'and the others stay');

select throws_ok(
	format(
		$$ select public.set_mailbox_holders(%s, array[%s, %s]::bigint[]) $$,
		pg_temp.mailbox_id('b'), pg_temp.member_id('gh_oyabun'), pg_temp.member_id('gh_member')
	),
	'42501',
	null,
	'but gives none to a member who may not hold a mailbox'
);
select throws_ok(
	format($$ select public.set_mailbox_holders(%s, array[%s]::bigint[]) $$, pg_temp.mailbox_id('b'), pg_temp.member_id('gh_trial')),
	'42501',
	null,
	'nor to a trial yakuza'
);
select throws_ok(
	format($$ select public.set_mailbox_holders(%s, array[%s]::bigint[]) $$, pg_temp.mailbox_id('b'), pg_temp.member_id('gh_no_account')),
	'42501',
	null,
	'nor to a member who cannot sign in'
);
select is(pg_temp.holders('b'), 'gh_oyabun', 'and a refused choice changes nothing');

select lives_ok(
	format($$ select public.set_mailbox_holders(%s, '{}') $$, pg_temp.mailbox_id('b')),
	'an empty list leaves a mailbox without a holder'
);
select is(pg_temp.holders('b'), 'nobody', 'nobody holds it then');

select throws_ok(
	$$ select public.set_mailbox_holders(-1, '{}') $$,
	'P0002',
	null,
	'a mailbox that does not exist gets no holders'
);

select throws_ok(
	format($$ insert into public.mailbox_holders (mailbox_id, member_id) values (%s, %s) $$, pg_temp.mailbox_id('b'), pg_temp.member_id('gh_oyabun')),
	'42501',
	null,
	'the holders are never written straight from the browser'
);
select throws_ok(
	format($$ delete from public.mailbox_holders where mailbox_id = %s $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'nor removed'
);

select pg_temp.sign_in('gh_oyabun');
select throws_ok(
	format($$ select public.set_mailbox_holders(%s, array[%s]::bigint[]) $$, pg_temp.mailbox_id('b'), pg_temp.member_id('gh_oyabun')),
	'42501',
	null,
	'the Oyabun does not set the holders'
);

select pg_temp.sign_in('gh_yakuza');
select throws_ok(
	format($$ select public.set_mailbox_holders(%s, '{}') $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'nor does a holder'
);
select is((select count(*) from public.mailbox_holders), 0::bigint, 'who holds which mailbox is for the web developers to read');

select pg_temp.as_mail_sync();
select throws_ok(
	$$ select * from public.mailbox_holders $$,
	'42501',
	null,
	'mail-sync does not read or change who holds a mailbox'
);

select pg_temp.as_anon();
select throws_ok(
	$$ select * from public.mailbox_holders $$,
	'42501',
	null,
	'anon reads no holders'
);
select throws_ok(
	format($$ select public.set_mailbox_holders(%s, '{}') $$, pg_temp.mailbox_id('a')),
	'42501',
	null,
	'nor sets them'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- 4. The forms stay with the Oyabun (9)
-- ---------------------------------------------------------------------------------------------------

select public.submit_form_message('contact', 'Name Surname', 'formulier@pgtap.invalid', 'Een onderwerp', 'Een vraag.', '/contact/');

select pg_temp.sign_in('gh_oyabun');
select public.reply_to_message(pg_temp.form_id('formulier@pgtap.invalid'), null, 'Dank je!');
select is(
	(select count(*) from public.form_messages where email = 'formulier@pgtap.invalid'),
	1::bigint,
	'the Oyabun reads the forms'
);
select is(
	(select count(*) from public.mail_messages where body = 'Dank je!'),
	1::bigint,
	'and the answers to them'
);

select pg_temp.sign_in('gh_head');
select is(
	(select count(*) from public.form_messages where email = 'formulier@pgtap.invalid'),
	0::bigint,
	'a hoofd yakuza with Berichten reads no forms'
);
select is(
	(select count(*) from public.mail_messages where body = 'Dank je!'),
	0::bigint,
	'nor the answers to them'
);
update public.form_messages set archived_at = now() where email = 'formulier@pgtap.invalid';
delete from public.form_messages where email = 'formulier@pgtap.invalid';
select throws_ok(
	format($$ select public.reply_to_message(%s, null, 'Hoi') $$, pg_temp.form_id('formulier@pgtap.invalid')),
	'42501',
	null,
	'nor answers one'
);

select pg_temp.sign_in('gh_developer');
select is(
	(select count(*) from public.form_messages where email = 'formulier@pgtap.invalid'),
	0::bigint,
	'a web developer reads no forms either'
);
update public.form_messages set archived_at = now() where email = 'formulier@pgtap.invalid';
select throws_ok(
	format($$ select public.reply_to_message(%s, null, 'Hoi') $$, pg_temp.form_id('formulier@pgtap.invalid')),
	'42501',
	null,
	'nor answers one'
);
select pg_temp.sign_out();

select is(
	(select count(*) from public.form_messages where email = 'formulier@pgtap.invalid' and archived_at is null),
	1::bigint,
	'nobody but the Oyabun archives or removes a form'
);

select is(
	(select count(*) from public.mail_messages where form_message_id is not null and body = 'Hoi'),
	0::bigint,
	'and no answer to a form went out from anyone else'
);


-- ---------------------------------------------------------------------------------------------------
-- 5. The rank decides, not the Berichten cell (5). Last, because it changes cells of the access table.
-- ---------------------------------------------------------------------------------------------------

update public.module_access set access = 'edit' where rank = 'event_manager' and module = 'messages';
select ok(
	not private.may_hold_mailbox(pg_temp.member_id('gh_event_manager')),
	'Bewerken on Berichten does not make an event manager a holder: the rank decides'
);

select pg_temp.sign_in('gh_developer');
select throws_ok(
	format($$ select public.set_mailbox_holders(%s, array[%s]::bigint[]) $$, pg_temp.mailbox_id('b'), pg_temp.member_id('gh_event_manager')),
	'42501',
	'Only a member who may hold a mailbox is given one',
	'so a web developer cannot give them one'
);
select pg_temp.sign_out();

update public.module_access set access = 'read' where rank = 'yakuza' and module = 'messages';
select ok(
	private.may_hold_mailbox(pg_temp.member_id('gh_yakuza')),
	'Lezen on Berichten does not take the mailbox from a yakuza'
);

select pg_temp.sign_in('gh_yakuza');
select is(
	(select count(*) from public.mail_messages where message_id = '<gh-1@pgtap.invalid>'),
	1::bigint,
	'so the yakuza holder still reads their mailbox'
);

select pg_temp.sign_out();
update public.module_access set access = 'none' where rank = 'oyabun' and module = 'messages';
select pg_temp.sign_in('gh_oyabun');
select is(
	(select count(*) from public.form_messages where email = 'formulier@pgtap.invalid'),
	1::bigint,
	'the forms follow the rank, not the cell: the Oyabun without Berichten still reads them'
);
select pg_temp.sign_out();

select * from finish();

rollback;
