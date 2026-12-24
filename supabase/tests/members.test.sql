-- pgTAP tests for Leden: warns and bans, member links and the message in Discord they are about, notes and removing
-- them, Amelia's member file, and the moderation log. Each group starts from the setup above it: after every group but
-- the last, the file rolls back to the savepoint shared_setup. The last group is not rolled back, or finish() would
-- find no checks at all.

begin;
\ir test_people.psql

select plan(135);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('member');
select pg_temp.make_member('member2');
select pg_temp.make_member('editor', 'stand_staff', 'editor');
select pg_temp.make_member('trial', 'trial_yakuza');
select pg_temp.make_member('yakuza', 'yakuza');
select pg_temp.make_member('yakuza2', 'yakuza');
select pg_temp.make_member('head', 'head_yakuza');
select pg_temp.make_member('oyabun', 'oyabun');
select pg_temp.make_member('treasurer', internal_role => 'treasurer');

-- A web developer who is also a yakuza, so Leden is open to them, and one who is a member, without Leden.
select pg_temp.make_member('webdev', 'yakuza', 'web_developer');
select pg_temp.make_member('webdev_only', internal_role => 'web_developer');

-- The ids of the notes a group writes, kept as the database owner, so a check still finds a note after it is
-- archived or deleted.
create temporary table notes (body text, id bigint);

create function pg_temp.kept_note(note_body text)
returns bigint
language sql
security definer
as $$
	select id from notes where body = note_body;
$$;

-- Whether a note's row is still in the database, read as the database owner.
create function pg_temp.is_stored(note_body text)
returns boolean
language sql
security definer
as $$
	select exists (select 1 from public.member_notes where id = pg_temp.kept_note(note_body));
$$;

savepoint shared_setup;

-- ===================================================================================================
-- Warns, bans and notes, step by step: the warn arithmetic (yellow 1 year, red 2 years, two yellows become a red, a
-- third red suggests a ban, revoking), a trial yakuza doing what a yakuza does, a member never reading anyone's warns,
-- Amelia's member file, notes and member links, bans and the unban from Amelia, the Discord queue, and the audit log
-- that cannot be changed.
-- ===================================================================================================

-- Someone from Amelia's member file who never signed in.
insert into public.members (discord_id, discord_name, discord_handle) values ('400000000000000099', 'Name Surname', 'md_no_account');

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
		'public.warns'::regclass, 'public.bans'::regclass, 'public.member_notes'::regclass, 'public.member_links'::regclass,
		'public.discord_actions'::regclass
	)),
	true,
	'RLS is on for every Leden table'
);

set local role anon;
select throws_ok('select * from public.warns', '42501', null, 'anon reads no warns');
select throws_ok('select public.give_warn(1, ''yellow'', ''x'')', '42501', null, 'anon gives no warn');
reset role;

-- ---------------------------------------------------------------------------------------------------
-- The warn arithmetic
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('yakuza');

select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'')',
		pg_temp.member_id('member')),
	$$values (false, false)$$,
	'a first yellow stays yellow'
);
select is(
	(select counts_until::date from public.warns where member_id = pg_temp.member_id('member') and colour = 'yellow'),
	(now() + interval '1 year')::date,
	'a yellow counts 1 year'
);

select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''yellow'', ''Opnieuw spoilers'')',
		pg_temp.member_id('member')),
	$$values (true, false)$$,
	'a second yellow while one counts becomes a red'
);
select results_eq(
	format('select colour::text, is_combined, counts_until::date from public.warns where member_id = %s and reason = ''Opnieuw spoilers''', pg_temp.member_id('member')),
	$$values ('red', true, (now() + interval '2 years')::date)$$,
	'the new warn is stored as a combined red that counts 2 years'
);
select is(
	(select merged_into is not null from public.warns where member_id = pg_temp.member_id('member') and reason = 'Spoilers zonder spoilertag'),
	true,
	'the older yellow now counts in the red'
);

reset role;
select results_eq(
	$$select pg_temp.counting('member', 'yellow'), pg_temp.counting('member', 'red')$$,
	$$values (0, 1)$$,
	'after two yellows: 0 yellow and 1 red count'
);
select pg_temp.sign_in('yakuza');

select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''red'', ''Schelden'')', pg_temp.member_id('member')),
	$$values (false, false)$$,
	'a second red that counts does not suggest a ban yet'
);

-- Two reds that count already: the third suggests a ban.
reset role;
insert into public.warns (member_id, colour, reason, counts_until)
select pg_temp.member_id('md_no_account'), 'red', reason, now() + interval '2 years'
from (values ('Eerste rode'), ('Tweede rode')) as earlier (reason);
select pg_temp.sign_in('yakuza');
select results_eq(
	format('select became_red, suggests_ban from public.give_warn(%s, ''red'', ''Derde keer'')', pg_temp.member_id('md_no_account')),
	$$values (false, true)$$,
	'a third red that counts suggests a ban'
);

-- A yellow that is over no longer combines.
reset role;
insert into public.warns (member_id, colour, reason, counts_until, created_at)
values (pg_temp.member_id('member2'), 'yellow', 'Lang geleden', now() - interval '1 day', now() - interval '1 year 1 day');
select pg_temp.sign_in('yakuza');

select is(
	(select became_red from public.give_warn(pg_temp.member_id('member2'), 'yellow', 'Ruzie zoeken')),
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
select is(pg_temp.counting('member2', 'yellow'), 0, 'a revoked warn no longer counts');
select pg_temp.sign_in('yakuza');

select lives_ok(
	format('select public.revoke_warn(%s, ''Was geen spoiler'')', (select id from public.warns where reason = 'Opnieuw spoilers')),
	'revoking a combined red'
);
reset role;
select results_eq(
	$$select pg_temp.counting('member', 'yellow'), pg_temp.counting('member', 'red')$$,
	$$values (1, 1)$$,
	'gives the older yellow back'
);

-- A yakuza with a warn of their own cannot take it back.
insert into public.warns (member_id, colour, reason, counts_until)
values (pg_temp.member_id('yakuza'), 'yellow', 'Eigen warn', now() + interval '1 year');
select pg_temp.sign_in('yakuza');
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

select pg_temp.sign_in('trial');
select lives_ok(
	format('select public.give_warn(%s, ''yellow'', ''Spam'')', pg_temp.member_id('member2')),
	'a trial yakuza gives a warn, as a yakuza does'
);

select pg_temp.sign_in('member');
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'')', pg_temp.member_id('member2')),
	'42501',
	null,
	'a member gives no warn'
);

select pg_temp.sign_in('editor');
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'')', pg_temp.member_id('member2')),
	'42501',
	null,
	'an editor (stand-staff) gives no warn'
);

select pg_temp.sign_in('yakuza');
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'')', pg_temp.member_id('yakuza')),
	'23514',
	null,
	'nobody warns themselves'
);

-- ---------------------------------------------------------------------------------------------------
-- What a member reads about warns
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('member2');
select is((select count(*)::int from public.warns), 0, 'a member reads no warns from the table, not even their own');
select is(
	(select count(*)::int from public.my_warns()),
	2,
	'my_warns gives a member their own warns, without the revoked one'
);

select pg_temp.sign_in('member');
select is((select count(*)::int from public.my_warns()), 2, 'and only their own');
select is(
	(select count(*)::int from public.notifications where kind = 'moderation'),
	3,
	'the member got a push for each warn'
);

select pg_temp.sign_in('treasurer');
select is((select count(*)::int from public.warns), 0, 'a treasurer (member rank) reads no warns');

select pg_temp.sign_in('yakuza');
select ok((select count(*) from public.warns) > 0, 'a yakuza reads the warns');

-- ---------------------------------------------------------------------------------------------------
-- Amelia's member file
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();
set local role service_role;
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
select pg_temp.sign_in('yakuza');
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

select pg_temp.sign_in('yakuza');
select lives_ok(
	format('insert into public.member_notes (member_id, body) values (%s, ''Netjes gemeld'')', pg_temp.member_id('member')),
	'a yakuza adds a note'
);
select is(
	(select written_by from public.member_notes where body = 'Netjes gemeld'),
	pg_temp.member_id('yakuza'),
	'under their own name'
);
select throws_ok(
	format('insert into public.member_notes (member_id, body, written_by) values (%s, ''x'', %s)', pg_temp.member_id('member'), pg_temp.member_id('head')),
	'42501',
	null,
	'a note cannot be written in someone else''s name'
);

select lives_ok(
	format('insert into public.member_links (member_id, other_member_id, kind, note) values (%s, %s, ''fight'', ''Ruzie over spoilers'')',
		pg_temp.member_id('member'), pg_temp.member_id('member2')),
	'a yakuza adds a koppeling'
);
select is(
	(select count(*)::int from public.member_links where pg_temp.member_id('member2') in (member_id, other_member_id)),
	1,
	'it stands at the other member too'
);
select throws_ok(
	format('insert into public.member_links (member_id, other_member_id, kind, note) values (%s, %s, ''other'', ''x'')', pg_temp.member_id('member'), pg_temp.member_id('member')),
	'23514',
	null,
	'a member cannot be linked to themselves'
);

select pg_temp.sign_in('member');
select is((select count(*)::int from public.member_notes), 0, 'a member reads no notes, also not about themselves');
select is((select count(*)::int from public.member_links), 0, 'nor koppelingen');
select throws_ok(
	format('insert into public.member_notes (member_id, body) values (%s, ''x'')', pg_temp.member_id('member2')),
	'42501',
	null,
	'a member writes no note'
);

select pg_temp.sign_in('trial');
select lives_ok(
	$$delete from public.member_links where note = 'Ruzie over spoilers'$$,
	'a trial yakuza removes a koppeling'
);

-- ---------------------------------------------------------------------------------------------------
-- Bans and the Discord queue
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('member');
select throws_ok(
	format('select public.ban_member(%s, ''x'')', pg_temp.member_id('member2')),
	'42501',
	null,
	'a member bans nobody'
);

select pg_temp.sign_in('trial');
select lives_ok(
	format('select public.ban_member(%s, ''Derde rode warn'')', pg_temp.member_id('member')),
	'a trial yakuza bans, as a yakuza does'
);
select throws_ok(
	format('select public.ban_member(%s, ''Nog een keer'')', pg_temp.member_id('member')),
	'23505',
	null,
	'a second ban while one stands is refused'
);
select throws_ok('select * from public.discord_actions', '42501', null, 'the browser cannot read the Discord queue');

reset role;
select results_eq(
	format('select kind::text, count(*)::int from public.discord_actions where discord_id = %L group by kind order by kind', (select discord_id from public.members where discord_handle = 'member')),
	$$values ('ban', 1), ('dm', 3)$$,
	'every warn queued a DM and the ban a Discord ban'
);
select results_eq(
	format('select private.is_banned(%s), private.banned_since(%s) = (now() at time zone ''Europe/Amsterdam'')::date', pg_temp.member_id('member'), pg_temp.member_id('member')),
	$$values (true, true)$$,
	'the scanner now sees the ban and its date'
);

select pg_temp.sign_in('member');
select is((select reason from public.my_ban()), 'Derde rode warn', 'a banned member reads their own ban');
select is((select count(*)::int from public.bans), 0, 'but not the bans table');

select pg_temp.sign_out();
set local role service_role;
select lives_ok(
	format('update public.bans set lifted_at = now() where member_id = %s and lifted_at is null', pg_temp.member_id('member')),
	'Amelia reports an unban through amelia-webhook'
);
reset role;
select is(private.is_banned(pg_temp.member_id('member')), false, 'after the unban the member is no longer banned');

-- ---------------------------------------------------------------------------------------------------
-- The audit log
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format('select action, count(*)::int from public.audit_log where subject_member_id = %s group by action order by action', pg_temp.member_id('member')),
	$$values ('ban_given', 1), ('ban_lifted', 1), ('link_added', 1), ('link_removed', 1), ('note_added', 1), ('warn_given', 3), ('warn_revoked', 1)$$,
	'every moderation step is in the log'
);
select is(
	(select actor_member_id from public.audit_log where action = 'link_removed' and subject_member_id = pg_temp.member_id('member')),
	pg_temp.member_id('trial'),
	'with who did it'
);
select throws_ok('delete from public.audit_log', '42501', null, 'the log cannot be emptied, not even by the owner');

select pg_temp.sign_in('yakuza');
select ok((select count(*) from public.audit_log where action = 'warn_given') > 0, 'Leden reads the moderation steps');
select is(
	(select count(*)::int from public.audit_log where action = 'internal_role_granted'),
	0,
	'but not the steps of Beheer'
);
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', null, 'a yakuza cannot change the log');

select pg_temp.sign_in('head');
select ok((select count(*) from public.audit_log where action = 'internal_role_granted') > 0, 'Beheer reads everything');

select pg_temp.sign_in('member');
select is((select count(*)::int from public.audit_log), 0, 'a member reads nothing in the log');

select pg_temp.sign_out();

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Warns and bans without a ticket: the columns are gone, give_warn and ban_member take only what a warn or ban is about
-- now and only a signed-in member may call them, the old calls with a ticket and a link no longer exist, and the log
-- keeps what each step said.
-- ===================================================================================================

-- ---------------------------------------------------------------------------------------------------
-- The columns and who may call the functions
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'warns', 'ticket_id', 'a warn points at no ticket');
select hasnt_column('public', 'warns', 'discord_link', 'nor has the old column for a link');
select hasnt_column('public', 'bans', 'ticket_id', 'a ban points at no ticket');

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.give_warn(bigint, public.warn_colour, text, text)', 'execute'),
			has_function_privilege(role, 'public.ban_member(bigint, text, boolean)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false)$$,
	'only a signed-in member may call give_warn and ban_member, which decide themselves who may warn and ban'
);

-- ---------------------------------------------------------------------------------------------------
-- Warning and banning, and what the log says
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('yakuza');

select lives_ok(
	format('select public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'')', pg_temp.member_id('member')),
	'a yakuza gives a warn with only its colour and reason'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, null)', pg_temp.member_id('member')),
	'42883',
	null,
	'the old warn with a ticket and a link no longer exists'
);
select lives_ok(
	format('select public.ban_member(%s, ''Tweede rode warn'')', pg_temp.member_id('member2')),
	'a yakuza bans with only a reason'
);
select throws_ok(
	format('select public.ban_member(%s, ''x'', null, true)', pg_temp.member_id('member')),
	'42883',
	null,
	'nor the old ban with a ticket'
);

reset role;
select results_eq(
	format(
		'select action, array(select key from jsonb_object_keys(details) as key order by key) from public.audit_log where subject_member_id in (%s, %s) order by action',
		pg_temp.member_id('member'),
		pg_temp.member_id('member2')
	),
	$$values
		('ban_given', array['also_in_discord', 'reason']),
		('warn_given', array['colour', 'is_combined', 'reason'])$$,
	'the log keeps what each step said'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- The message in Discord a warn or a member link is about: give_warn takes it or leaves it out, only a link to a
-- message in Discord is stored, a yakuza adds a link with one, and a member still adds none.
-- ===================================================================================================

-- ---------------------------------------------------------------------------------------------------
-- The columns and who may call give_warn
-- ---------------------------------------------------------------------------------------------------

select has_column('public', 'warns', 'discord_message_url', 'a warn may point at a message in Discord');
select has_column('public', 'member_links', 'discord_message_url', 'and so may a member link');

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.give_warn(bigint, public.warn_colour, text, text)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false), ('authenticated', true), ('service_role', false)$$,
	'only a signed-in member may call give_warn, which decides itself who may warn'
);

-- ---------------------------------------------------------------------------------------------------
-- Warns with and without a message
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('yakuza');

select lives_ok(
	format(
		'select public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'', ''https://discord.com/channels/1/2/3'')',
		pg_temp.member_id('member')
	),
	'a yakuza gives a warn with the message it is about'
);
select lives_ok(
	format('select public.give_warn(%s, ''red'', ''Schelden'')', pg_temp.member_id('member2')),
	'and one without, leaving the message out'
);
select lives_ok(
	format('select public.give_warn(%s, ''red'', ''Schelden'', ''  '')', pg_temp.member_id('member')),
	'or leaving it empty'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', ''https://example.com/channels/1/2/3'')', pg_temp.member_id('member2')),
	'23514',
	null,
	'an address that is not a message in Discord is refused'
);

reset role;
select results_eq(
	format(
		'select reason, discord_message_url from public.warns where member_id in (%s, %s) order by id',
		pg_temp.member_id('member'),
		pg_temp.member_id('member2')
	),
	$$values
		('Spoilers zonder spoilertag', 'https://discord.com/channels/1/2/3'),
		('Schelden', null),
		('Schelden', null)$$,
	'each warn keeps its message, an empty one as none'
);

-- ---------------------------------------------------------------------------------------------------
-- Member links with a message
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('yakuza');

select lives_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, discord_message_url) values (%s, %s, ''drove_away'', ''Joeg iemand weg'', ''https://discord.com/channels/1/2/4'')',
		pg_temp.member_id('member'),
		pg_temp.member_id('member2')
	),
	'a yakuza adds a link with the message it is about'
);
select throws_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, discord_message_url) values (%s, %s, ''fight'', ''Ruzie'', ''discord.com/channels/1/2/5'')',
		pg_temp.member_id('member'),
		pg_temp.member_id('member2')
	),
	'23514',
	null,
	'a link to anything but a message in Discord is refused'
);
select is(
	(select discord_message_url from public.member_links where note = 'Joeg iemand weg'),
	'https://discord.com/channels/1/2/4',
	'the link keeps its message'
);

select pg_temp.sign_in('member');

select throws_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, discord_message_url) values (%s, %s, ''fight'', ''x'', ''https://discord.com/channels/1/2/6'')',
		pg_temp.member_id('member2'),
		pg_temp.member_id('yakuza')
	),
	'42501',
	null,
	'a member still adds no link'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Without tickets: the tables, the column of a member link and the check for who may read them are gone, and a member
-- link is added and logged without a ticket.
-- ===================================================================================================

-- ---------------------------------------------------------------------------------------------------
-- What is gone
-- ---------------------------------------------------------------------------------------------------

select hasnt_table('public', 'tickets', 'the tickets are gone');
select hasnt_table('public', 'ticket_participants', 'and who was in them');
select hasnt_column('public', 'member_links', 'ticket_id', 'a member link points at no ticket');
select hasnt_function('private', 'can_read_tickets', 'nor is there a check for who may read tickets');

-- ---------------------------------------------------------------------------------------------------
-- A member link, and what the log says
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('yakuza');
select lives_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note) values (%s, %s, ''fight'', ''Ruzie over spoilers'')',
		pg_temp.member_id('member'),
		pg_temp.member_id('member2')
	),
	'a yakuza adds a member link'
);

reset role;
select results_eq(
	format(
		'select action, array(select key from jsonb_object_keys(details) as key order by key) from public.audit_log where subject_member_id = %s',
		pg_temp.member_id('member')
	),
	$$values ('link_added', array['kind', 'other_member_id'])$$,
	'the log says who the link is with and what kind, and names no ticket'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Removing a note about a member: a yakuza archives their own note (the row stays, nobody but the three who delete
-- notes reads it any more) and cannot remove someone else's, a head yakuza, the oyabun and a web developer delete any
-- note for real (an active one or an archived one), a web developer without Leden reads and removes nothing, read-only
-- Leden and a member cannot remove one, nobody un-archives, edits or adds an archived note through the API, and the
-- moderation log has the same step for both ways.
-- ===================================================================================================

-- The editor (stand staff) reads Leden through the editor role, given read access to it here.
update public.module_access set access = 'read' where internal_role = 'editor' and module = 'members';

-- Five notes about the member written by the yakuza, and one by the other yakuza.
insert into public.member_notes (member_id, body, written_by)
select pg_temp.member_id('member'), body, pg_temp.member_id('yakuza')
from unnest(array['Eerste', 'Tweede', 'Derde', 'Vierde', 'Vijfde']) as body;
insert into public.member_notes (member_id, body, written_by)
values (pg_temp.member_id('member'), 'Zesde', pg_temp.member_id('yakuza2'));

insert into notes
select body, id from public.member_notes where body in ('Eerste', 'Tweede', 'Derde', 'Vierde', 'Vijfde', 'Zesde');

select has_column('public', 'member_notes', 'archived_at', 'a note has the moment it was archived');
select has_column('public', 'member_notes', 'archived_by', 'and who archived it');
select has_function('public', 'remove_member_note', array['bigint'], 'remove_member_note() exists');

-- ---------------------------------------------------------------------------------------------------
-- A yakuza archives
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('yakuza');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Eerste')), 'a yakuza removes their own note');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 0, 'it is gone for them');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Eerste')),
	'P0002',
	null,
	'and they cannot reach it any more'
);
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Zesde')),
	'42501',
	null,
	'a yakuza cannot remove a note someone else wrote'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Eerste'), 'but the row is still in the database');
select is(
	(select archived_by from public.member_notes where id = pg_temp.kept_note('Eerste')),
	pg_temp.member_id('yakuza'),
	'archived by the yakuza'
);
select ok((select archived_at is not null from public.member_notes where id = pg_temp.kept_note('Eerste')), 'with when');

select pg_temp.sign_in('yakuza2');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 0, 'another yakuza does not read it');
select is((select count(*)::int from public.member_notes), 5, 'and still reads the five active notes');

select pg_temp.sign_in('head');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 1, 'a head yakuza reads the archived note');
select pg_temp.sign_in('oyabun');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 1, 'the oyabun reads it');
select pg_temp.sign_in('webdev');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 1, 'a web developer reads it');

select pg_temp.sign_in('yakuza');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Derde')), 'a yakuza removes a second note');

-- ---------------------------------------------------------------------------------------------------
-- The three delete
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('head');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Tweede')), 'a head yakuza removes an active note');
select pg_temp.sign_in('oyabun');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Eerste')), 'the oyabun removes an archived note');
select pg_temp.sign_in('webdev');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Vierde')), 'a web developer removes an active note');
select throws_ok('select public.remove_member_note(-1)', 'P0002', null, 'a note that does not exist cannot be removed');

select pg_temp.sign_out();
select ok(not pg_temp.is_stored('Tweede'), 'the head yakuza deleted it');
select ok(not pg_temp.is_stored('Eerste'), 'the oyabun deleted the archived note');
select ok(not pg_temp.is_stored('Vierde'), 'the web developer deleted it');

-- ---------------------------------------------------------------------------------------------------
-- Who cannot
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('editor');
select is((select count(*)::int from public.member_notes), 2, 'read-only Leden reads the active notes only');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'read-only Leden cannot remove a note'
);

select pg_temp.sign_in('webdev_only');
select is((select count(*)::int from public.member_notes), 0, 'a web developer without Leden reads no note, archived ones included');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'and cannot remove one'
);

select pg_temp.sign_in('member');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'a member cannot remove a note'
);

select pg_temp.sign_in('yakuza');
select throws_ok(
	format('update public.member_notes set body = ''x'' where id = %s', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'nobody edits a note through the API'
);
select throws_ok(
	format('delete from public.member_notes where id = %s', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'nor deletes one past the function'
);

select throws_ok(
	format(
		'insert into public.member_notes (member_id, body, archived_at, archived_by) values (%s, ''x'', now(), %s)',
		pg_temp.member_id('member'),
		pg_temp.member_id('yakuza')
	),
	'42501',
	null,
	'nor adds a note that is archived already'
);

select pg_temp.sign_in('head');
select throws_ok(
	format('update public.member_notes set archived_at = null, archived_by = null where id = %s', pg_temp.kept_note('Derde')),
	'42501',
	null,
	'not even a head yakuza un-archives a note'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Vijfde'), 'the note they tried stays');

-- ---------------------------------------------------------------------------------------------------
-- The moderation log
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format(
		'select actor_member_id from public.audit_log where action = ''note_removed'' and subject_member_id = %s order by id',
		pg_temp.member_id('member')
	),
	format(
		'values (%s::bigint), (%s::bigint), (%s::bigint), (%s::bigint)',
		pg_temp.member_id('yakuza'),
		pg_temp.member_id('yakuza'),
		pg_temp.member_id('head'),
		pg_temp.member_id('webdev')
	),
	'archiving and deleting an active note are the same step, by who did it'
);
select is(
	(select count(*)::int from public.audit_log where action <> 'note_added' and action <> 'note_removed' and subject_member_id = pg_temp.member_id('member')),
	0,
	'with no other step that shows a note was only archived, also not when the archived note was deleted'
);

select pg_temp.sign_in('yakuza2');
select is((select count(*)::int from public.audit_log where action = 'note_removed'), 4, 'Leden reads the removals in its log');

select pg_temp.sign_out();

rollback to savepoint shared_setup;

-- ===================================================================================================
-- Removing a note about yourself: the oyabun archives an active note about themselves instead of deleting it (the row
-- stays, archived by them) and still reads it, cannot remove it once it is archived, and a head yakuza then deletes it
-- for good; the log has one "note_removed" for it. A web developer archives a note about themselves too.
-- ===================================================================================================

-- Notes written by the yakuza: two about the oyabun and one about the web developer.
insert into public.member_notes (member_id, body, written_by)
values
	(pg_temp.member_id('oyabun'), 'Over de oyabun', pg_temp.member_id('yakuza')),
	(pg_temp.member_id('oyabun'), 'Nog een over de oyabun', pg_temp.member_id('yakuza')),
	(pg_temp.member_id('webdev'), 'Over de web developer', pg_temp.member_id('yakuza'));

insert into notes
select body, id from public.member_notes
where body in ('Over de oyabun', 'Nog een over de oyabun', 'Over de web developer');

-- ---------------------------------------------------------------------------------------------------
-- The oyabun archives a note about themselves
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('oyabun');
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de oyabun')),
	'the oyabun removes a note about themselves'
);
select is(
	(select count(*)::int from public.member_notes where id = pg_temp.kept_note('Over de oyabun') and archived_at is not null),
	1,
	'and still reads it, as an archived note'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Over de oyabun'), 'the row is still in the database');
select is(
	(select archived_by from public.member_notes where id = pg_temp.kept_note('Over de oyabun')),
	pg_temp.member_id('oyabun'),
	'archived by the oyabun'
);

select pg_temp.sign_in('oyabun');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de oyabun')),
	'42501',
	null,
	'the oyabun cannot remove the archived note about themselves'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Over de oyabun'), 'so it stays');

-- ---------------------------------------------------------------------------------------------------
-- Another of the three deletes it
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('head');
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de oyabun')),
	'a head yakuza removes the archived note about the oyabun'
);
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Nog een over de oyabun')),
	'and an active one'
);

select pg_temp.sign_out();
select ok(not pg_temp.is_stored('Over de oyabun'), 'the archived note is deleted for good');
select ok(not pg_temp.is_stored('Nog een over de oyabun'), 'the active one too');

-- ---------------------------------------------------------------------------------------------------
-- A web developer
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('webdev');
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de web developer')),
	'a web developer removes a note about themselves'
);

select pg_temp.sign_out();
select is(
	(select archived_by from public.member_notes where id = pg_temp.kept_note('Over de web developer')),
	pg_temp.member_id('webdev'),
	'which archives it'
);

-- ---------------------------------------------------------------------------------------------------
-- The moderation log
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format(
		'select actor_member_id from public.audit_log where action = ''note_removed'' and subject_member_id = %s order by id',
		pg_temp.member_id('oyabun')
	),
	format(
		'values (%s::bigint), (%s::bigint)',
		pg_temp.member_id('oyabun'),
		pg_temp.member_id('head')
	),
	'one "note_removed" per note about the oyabun: the archived one by the oyabun, the active one by the head yakuza'
);

select * from finish();

rollback;
