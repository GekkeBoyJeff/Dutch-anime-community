-- pgTAP tests for Leden (migration create_moderation): the warn arithmetic (yellow 1 year, red 2 years, two yellows
-- become a red, a second red suggests a ban, revoking), a trial yakuza doing what a yakuza does, a member never reading
-- anyone's warns, tickets that only the moderation ranks read and nobody writes from the browser, notes and koppelingen,
-- bans and the unban from Amelia, the Discord queue, and the audit log that cannot be changed. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(70);

-- ---------------------------------------------------------------------------------------------------
-- Test people, tickets, and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-md' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 7) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4000000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'md_member', 'member'),
		(2, 'md_member2', 'member'),
		(3, 'md_editor', 'stand_staff'),
		(4, 'md_trial', 'trial_yakuza'),
		(5, 'md_yakuza', 'yakuza'),
		(6, 'md_head', 'head_yakuza'),
		(7, 'md_treasurer', 'member')
) as person (number, handle, rank);

-- Someone from Amelia's member file who never signed in.
insert into public.members (discord_id, discord_name, discord_handle) values ('400000000000000099', 'Name Surname', 'md_no_account');

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle = 'md_editor';
insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer' from public.members where discord_handle = 'md_treasurer';

insert into public.tickets (number, subject, closed_at)
values ('pgtap-ticket-1', 'Spoilers', now()), ('pgtap-ticket-2', 'Ruzie', now());

insert into public.ticket_participants (ticket_id, discord_id, name)
select ticket.id, member.discord_id, member.discord_name
from public.tickets as ticket
join public.members as member on (ticket.number, member.discord_handle) in (
	('pgtap-ticket-1', 'md_member'),
	('pgtap-ticket-1', 'md_yakuza'),
	('pgtap-ticket-2', 'md_member2')
);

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

create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- Lookups as the database owner (security definer), so they also work while signed in as someone who may not read
-- members or tickets.
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

create function pg_temp.ticket_id(ticket_number text)
returns bigint
language sql
security definer
as $$
	select id from public.tickets where number = ticket_number;
$$;


-- How many warns of a colour count for someone, read as the database owner.
create function pg_temp.counting(handle text, warn_colour public.warn_colour)
returns integer
language sql
as $$
	select private.counting_warns(pg_temp.member_id(handle), warn_colour);
$$;


-- ---------------------------------------------------------------------------------------------------
-- RLS and anon
-- ---------------------------------------------------------------------------------------------------

select is(
	(select bool_and(relrowsecurity) from pg_class where oid in (
		'public.tickets'::regclass, 'public.ticket_participants'::regclass, 'public.warns'::regclass, 'public.bans'::regclass,
		'public.member_notes'::regclass, 'public.member_links'::regclass, 'public.discord_actions'::regclass
	)),
	true,
	'RLS is on for every Leden table'
);

set local role anon;
select throws_ok('select * from public.warns', '42501', null, 'anon reads no warns');
select throws_ok('select * from public.tickets', '42501', null, 'anon reads no tickets');
select throws_ok('select public.give_warn(1, ''yellow'', ''x'', null, ''https://discord.com/channels/1/2/3'')', '42501', null, 'anon gives no warn');
reset role;


-- ---------------------------------------------------------------------------------------------------
-- The warn arithmetic
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('md_yakuza');

select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'', %s)',
		pg_temp.member_id('md_member'), pg_temp.ticket_id('pgtap-ticket-1')),
	$$values (false, false)$$,
	'a first yellow stays yellow'
);
select is(
	(select counts_until::date from public.warns where member_id = pg_temp.member_id('md_member') and colour = 'yellow'),
	(now() + interval '1 year')::date,
	'a yellow counts 1 year'
);

select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''yellow'', ''Opnieuw spoilers'', null, ''https://discord.com/channels/1/2/3'')',
		pg_temp.member_id('md_member')),
	$$values (true, false)$$,
	'a second yellow while one counts becomes a red'
);
select results_eq(
	format('select colour::text, is_combined, counts_until::date from public.warns where member_id = %s and reason = ''Opnieuw spoilers''', pg_temp.member_id('md_member')),
	$$values ('red', true, (now() + interval '2 years')::date)$$,
	'the new warn is stored as a combined red that counts 2 years'
);
select is(
	(select merged_into is not null from public.warns where member_id = pg_temp.member_id('md_member') and reason = 'Spoilers zonder spoilertag'),
	true,
	'the older yellow now counts in the red'
);

reset role;
select results_eq(
	$$select pg_temp.counting('md_member', 'yellow'), pg_temp.counting('md_member', 'red')$$,
	$$values (0, 1)$$,
	'after two yellows: 0 yellow and 1 red count'
);
select pg_temp.sign_in('md_yakuza');

select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''red'', ''Schelden'', null, ''https://discord.com/channels/1/2/4'')', pg_temp.member_id('md_member')),
	$$values (false, true)$$,
	'a second red that counts suggests a ban'
);

-- A yellow that is over no longer combines.
reset role;
insert into public.warns (member_id, colour, reason, discord_link, counts_until, created_at)
values (pg_temp.member_id('md_member2'), 'yellow', 'Lang geleden', 'https://discord.com/channels/1/2/5', now() - interval '1 day', now() - interval '1 year 1 day');
select pg_temp.sign_in('md_yakuza');

select is(
	(select became_red from public.give_warn(pg_temp.member_id('md_member2'), 'yellow', 'Ruzie zoeken', pg_temp.ticket_id('pgtap-ticket-2'))),
	false,
	'a yellow that is over does not combine with a new one'
);

select throws_ok(
	format('select public.revoke_warn(%s, '' '')', (select id from public.warns where reason = 'Ruzie zoeken')),
	'23514',
	null,
	'revoking needs a reason'
);
select lives_ok(
	format('select public.revoke_warn(%s, ''Verkeerd lid'')', (select id from public.warns where reason = 'Ruzie zoeken')),
	'a yakuza revokes a warn with a reason'
);
reset role;
select is(pg_temp.counting('md_member2', 'yellow'), 0, 'a revoked warn no longer counts');
select pg_temp.sign_in('md_yakuza');

select lives_ok(
	format('select public.revoke_warn(%s, ''Was geen spoiler'')', (select id from public.warns where reason = 'Opnieuw spoilers')),
	'revoking a combined red'
);
reset role;
select results_eq(
	$$select pg_temp.counting('md_member', 'yellow'), pg_temp.counting('md_member', 'red')$$,
	$$values (1, 1)$$,
	'gives the older yellow back'
);


-- A yakuza with a warn of their own cannot take it back.
insert into public.warns (member_id, colour, reason, discord_link, counts_until)
values (pg_temp.member_id('md_yakuza'), 'yellow', 'Eigen warn', 'https://discord.com/channels/1/2/7', now() + interval '1 year');
select pg_temp.sign_in('md_yakuza');
select throws_ok(
	format('select public.revoke_warn(%s, ''Vind ik niet terecht'')', (select id from public.warns where reason = 'Eigen warn')),
	'42501',
	'revoke_warn: you cannot revoke your own warn',
	'nobody revokes their own warn'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- Who gives warns
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('md_trial');
select lives_ok(
	format('select public.give_warn(%s, ''yellow'', ''Spam'', null, ''https://discord.com/channels/1/2/6'')', pg_temp.member_id('md_member2')),
	'a trial yakuza gives a warn, as a yakuza does'
);

select pg_temp.sign_in('md_member');
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, ''https://discord.com/channels/1/2/3'')', pg_temp.member_id('md_member2')),
	'42501',
	null,
	'a member gives no warn'
);

select pg_temp.sign_in('md_editor');
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, ''https://discord.com/channels/1/2/3'')', pg_temp.member_id('md_member2')),
	'42501',
	null,
	'an editor (stand-staff) gives no warn'
);

select pg_temp.sign_in('md_yakuza');
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, ''https://discord.com/channels/1/2/3'')', pg_temp.member_id('md_yakuza')),
	'23514',
	null,
	'nobody warns themselves'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', %s)', pg_temp.member_id('md_member2'), pg_temp.ticket_id('pgtap-ticket-1')),
	'23514',
	null,
	'a warn with a ticket the member was not in is refused'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', %s, ''https://discord.com/channels/1/2/3'')', pg_temp.member_id('md_member'), pg_temp.ticket_id('pgtap-ticket-1')),
	'23514',
	null,
	'a warn has a ticket or a link, not both'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, ''https://example.com/'')', pg_temp.member_id('md_member')),
	'23514',
	null,
	'a link that is not a Discord message is refused'
);


-- ---------------------------------------------------------------------------------------------------
-- What a member reads about warns
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('md_member2');
select is((select count(*)::int from public.warns), 0, 'a member reads no warns from the table, not even their own');
select is(
	(select count(*)::int from public.my_warns()),
	2,
	'my_warns gives a member their own warns, without the revoked one'
);

select pg_temp.sign_in('md_member');
select is((select count(*)::int from public.my_warns()), 2, 'and only their own');
select is(
	(select count(*)::int from public.notifications where kind = 'moderation'),
	3,
	'the member got a push for each warn'
);

select pg_temp.sign_in('md_treasurer');
select is((select count(*)::int from public.warns), 0, 'a treasurer (member rank) reads no warns');

select pg_temp.sign_in('md_yakuza');
select ok((select count(*) from public.warns) > 0, 'a yakuza reads the warns');


-- ---------------------------------------------------------------------------------------------------
-- Tickets
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('md_member');
select is((select count(*)::int from public.tickets), 0, 'a member reads no tickets, also not their own');
select is((select count(*)::int from public.ticket_participants), 0, 'nor who was in them');
select throws_ok(
	$$insert into public.tickets (number, subject, closed_at) values ('x', 'x', now())$$,
	'42501',
	null,
	'a member cannot insert a ticket'
);

select pg_temp.sign_in('md_editor');
select is((select count(*)::int from public.tickets), 0, 'an editor reads no tickets');

select pg_temp.sign_in('md_trial');
select is((select count(*)::int from public.tickets where number like 'pgtap-%'), 2, 'a trial yakuza reads the tickets');

select pg_temp.sign_in('md_yakuza');
select throws_ok(
	$$insert into public.tickets (number, subject, closed_at) values ('x', 'x', now())$$,
	'42501',
	null,
	'a yakuza cannot insert a ticket from the browser either'
);
select throws_ok(
	$$update public.tickets set subject = 'x'$$,
	'42501',
	null,
	'nor change one'
);

select pg_temp.sign_out();
set local role service_role;
select lives_ok(
	$$insert into public.tickets (number, subject, closed_at) values ('pgtap-ticket-3', 'Vraag', now())$$,
	'amelia-webhook (the secret key) inserts tickets'
);
select is(
	public.save_member_file('[{"discord_id": "400000000000000099", "name": "Name Surname", "handle": "md_renamed", "in_server": false}, {"discord_id": "400000000000000098", "name": "Name Surname", "handle": "md_new", "in_server": true}]'),
	2,
	'amelia-webhook saves the member file: one known, one new'
);
reset role;
select results_eq(
	$$select discord_handle, in_server, rank::text from public.members where discord_id in ('400000000000000099', '400000000000000098') order by discord_id$$,
	$$values ('md_new', true, 'member'), ('md_renamed', false, 'member')$$,
	'the known member is updated and the new one added, as a plain member'
);
select pg_temp.sign_in('md_yakuza');
select throws_ok(
	$$select public.save_member_file('[]')$$,
	'42501',
	null,
	'the browser cannot save a member file'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- Notes and koppelingen
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('md_yakuza');
select lives_ok(
	format('insert into public.member_notes (member_id, body) values (%s, ''Netjes gemeld'')', pg_temp.member_id('md_member')),
	'a yakuza adds a note'
);
select is(
	(select written_by from public.member_notes where body = 'Netjes gemeld'),
	pg_temp.member_id('md_yakuza'),
	'under their own name'
);
select throws_ok(
	format('insert into public.member_notes (member_id, body, written_by) values (%s, ''x'', %s)', pg_temp.member_id('md_member'), pg_temp.member_id('md_head')),
	'42501',
	null,
	'a note cannot be written in someone else''s name'
);

select lives_ok(
	format('insert into public.member_links (member_id, other_member_id, kind, note, ticket_id) values (%s, %s, ''fight'', ''Ruzie over spoilers'', %s)',
		pg_temp.member_id('md_member'), pg_temp.member_id('md_member2'), pg_temp.ticket_id('pgtap-ticket-1')),
	'a yakuza adds a koppeling'
);
select is(
	(select count(*)::int from public.member_links where pg_temp.member_id('md_member2') in (member_id, other_member_id)),
	1,
	'it stands at the other member too'
);
select throws_ok(
	format('insert into public.member_links (member_id, other_member_id, kind, note) values (%s, %s, ''other'', ''x'')', pg_temp.member_id('md_member'), pg_temp.member_id('md_member')),
	'23514',
	null,
	'a member cannot be linked to themselves'
);

select pg_temp.sign_in('md_member');
select is((select count(*)::int from public.member_notes), 0, 'a member reads no notes, also not about themselves');
select is((select count(*)::int from public.member_links), 0, 'nor koppelingen');
select throws_ok(
	format('insert into public.member_notes (member_id, body) values (%s, ''x'')', pg_temp.member_id('md_member2')),
	'42501',
	null,
	'a member writes no note'
);

select pg_temp.sign_in('md_trial');
select lives_ok(
	$$delete from public.member_links where note = 'Ruzie over spoilers'$$,
	'a trial yakuza removes a koppeling'
);


-- ---------------------------------------------------------------------------------------------------
-- Bans and the Discord queue
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('md_member');
select throws_ok(
	format('select public.ban_member(%s, ''x'')', pg_temp.member_id('md_member2')),
	'42501',
	null,
	'a member bans nobody'
);

select pg_temp.sign_in('md_trial');
select lives_ok(
	format('select public.ban_member(%s, ''Tweede rode warn'', %s)', pg_temp.member_id('md_member'), pg_temp.ticket_id('pgtap-ticket-1')),
	'a trial yakuza bans, as a yakuza does'
);
select throws_ok(
	format('select public.ban_member(%s, ''Nog een keer'')', pg_temp.member_id('md_member')),
	'23505',
	null,
	'a second ban while one stands is refused'
);
select throws_ok('select * from public.discord_actions', '42501', null, 'the browser cannot read the Discord queue');

reset role;
select results_eq(
	format('select kind::text, count(*)::int from public.discord_actions where discord_id = %L group by kind order by kind', (select discord_id from public.members where discord_handle = 'md_member')),
	$$values ('ban', 1), ('dm', 3)$$,
	'every warn queued a DM and the ban a Discord ban'
);
select results_eq(
	format('select private.is_banned(%s), private.banned_since(%s) = (now() at time zone ''Europe/Amsterdam'')::date', pg_temp.member_id('md_member'), pg_temp.member_id('md_member')),
	$$values (true, true)$$,
	'the scanner now sees the ban and its date'
);

select pg_temp.sign_in('md_member');
select is((select reason from public.my_ban()), 'Tweede rode warn', 'a banned member reads their own ban');
select is((select count(*)::int from public.bans), 0, 'but not the bans table');

select pg_temp.sign_out();
set local role service_role;
select lives_ok(
	format('update public.bans set lifted_at = now() where member_id = %s and lifted_at is null', pg_temp.member_id('md_member')),
	'Amelia reports an unban through amelia-webhook'
);
reset role;
select is(private.is_banned(pg_temp.member_id('md_member')), false, 'after the unban the member is no longer banned');


-- ---------------------------------------------------------------------------------------------------
-- The audit log
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select action, count(*)::int from public.audit_log where subject_member_id = %s group by action order by action', pg_temp.member_id('md_member')),
	$$values ('ban_given', 1), ('ban_lifted', 1), ('link_added', 1), ('link_removed', 1), ('note_added', 1), ('warn_given', 3), ('warn_revoked', 1)$$,
	'every moderation step is in the log'
);
select is(
	(select actor_member_id from public.audit_log where action = 'link_removed' and subject_member_id = pg_temp.member_id('md_member')),
	pg_temp.member_id('md_trial'),
	'with who did it'
);
select throws_ok('delete from public.audit_log', '42501', null, 'the log cannot be emptied, not even by the owner');

select pg_temp.sign_in('md_yakuza');
select ok((select count(*) from public.audit_log where action = 'warn_given') > 0, 'Leden reads the moderation steps');
select is(
	(select count(*)::int from public.audit_log where action = 'internal_role_granted'),
	0,
	'but not the steps of Beheer'
);
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', null, 'a yakuza cannot change the log');

select pg_temp.sign_in('md_head');
select ok((select count(*) from public.audit_log where action = 'internal_role_granted') > 0, 'Beheer reads everything');

select pg_temp.sign_in('md_member');
select is((select count(*)::int from public.audit_log), 0, 'a member reads nothing in the log');

select pg_temp.sign_out();

select * from finish();

rollback;
