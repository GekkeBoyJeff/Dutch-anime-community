-- pgTAP tests for the clean-up of personal data past its period (migrations remove_old_personal_data,
-- keep_moderation_while_in_server and remove_old_notifications): who may run it, that nothing can block it, the database rules it relies on, every
-- rule with a row a day inside its period that stays and one past it that goes or loses its member, the two ways a
-- member leaves, the files for remove-expired-files, the counts a run returns, and that a second run changes nothing.
-- The job runs the way pg_cron runs it: as the database owner, with nobody signed in. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(50);

create function pg_temp.member_id(handle text)
returns bigint
language sql
as $$ select id from public.members where discord_handle = handle $$;

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$ select id from public.events where slug = event_slug $$;

-- The moments around each period: a day past it, and a day inside it.
create function pg_temp.past(period interval)
returns timestamptz
language sql
as $$ select now() - period - interval '1 day' $$;

create function pg_temp.inside(period interval)
returns timestamptz
language sql
as $$ select now() - period + interval '1 day' $$;

-- Today in Dutch time, the day the date rules count from.
create function pg_temp.today()
returns date
language sql
as $$ select (now() at time zone 'Europe/Amsterdam')::date $$;

-- 31 December of a year this many years back: the last day of a money year.
create function pg_temp.year_end(years_back integer)
returns date
language sql
as $$ select make_date(extract(year from pg_temp.today())::integer - years_back, 12, 31) $$;

-- The people. Four with a site account: one not active for two years and a day, one a day inside that, one whose old
-- sign-in has a fresh session (an installed app), one who never signed in at all. The others come from Amelia's
-- member file only.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, last_sign_in_at)
values
	('e0000000-0000-4000-8000-000000000001', 'pgtap-clean-old@test.invalid', '{"provider": "email"}', '{}', pg_temp.past('2 years')),
	('e0000000-0000-4000-8000-000000000002', 'pgtap-clean-fresh@test.invalid', '{"provider": "email"}', '{}', now() - interval '3 years'),
	('e0000000-0000-4000-8000-000000000003', 'pgtap-clean-never@test.invalid', '{"provider": "email"}', '{}', null),
	('e0000000-0000-4000-8000-000000000004', 'pgtap-clean-almost@test.invalid', '{"provider": "email"}', '{}', pg_temp.inside('2 years'));

insert into auth.sessions (id, user_id, created_at, updated_at, refreshed_at)
values (
	'e1000000-0000-4000-8000-000000000002',
	'e0000000-0000-4000-8000-000000000002',
	now() - interval '3 years',
	now() - interval '1 day',
	(now() - interval '1 day') at time zone 'UTC'
);

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, in_server, last_seen_at)
values
	('70000000000000001', 'e0000000-0000-4000-8000-000000000001', 'Name Surname', 'cl_old', 'yakuza', true, now()),
	('70000000000000002', 'e0000000-0000-4000-8000-000000000002', 'Name Surname', 'cl_fresh', 'member', true, now()),
	('70000000000000003', 'e0000000-0000-4000-8000-000000000003', 'Name Surname', 'cl_never', 'member', true, now()),
	('70000000000000011', 'e0000000-0000-4000-8000-000000000004', 'Name Surname', 'cl_almost', 'member', true, now()),
	('70000000000000004', null, 'Name Surname', 'cl_gone', 'member', false, pg_temp.past('2 years')),
	('70000000000000005', null, 'Name Surname', 'cl_gone_clean', 'member', false, pg_temp.past('2 years')),
	('70000000000000006', null, 'Name Surname', 'cl_seen_almost', 'member', false, pg_temp.inside('2 years')),
	('70000000000000007', null, 'Name Surname', 'cl_in_server', 'member', true, now() - interval '3 years'),
	('70000000000000008', null, 'Name Surname', 'cl_never_seen', 'member', false, null),
	('70000000000000009', null, 'Name Surname', 'cl_waiter', 'member', true, now()),
	('70000000000000010', null, 'Name Surname', 'cl_moderator', 'yakuza', true, now());

insert into public.member_internal_roles (member_id, internal_role) values (pg_temp.member_id('cl_old'), 'editor');

-- Events: one still to come with a waiting list; one over a year and a day ago, one over a day less than a year ago;
-- one without an end that started a year and a day ago; a weekly one that started three years ago; two cons with staff.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place, signup_limit, is_weekly)
values
	('pgtap-clean-upcoming', 'meetup', 'published', 'Straks', now() + interval '10 days', null, 'Leiden', 1, false),
	('pgtap-clean-past', 'meetup', 'published', 'Voorbij', pg_temp.past('1 year') - interval '2 hours', pg_temp.past('1 year'), 'Leiden', null, false),
	('pgtap-clean-inside', 'meetup', 'published', 'Net binnen', pg_temp.inside('1 year') - interval '2 hours', pg_temp.inside('1 year'), 'Leiden', null, false),
	('pgtap-clean-no-end', 'meetup', 'published', 'Zonder einde', pg_temp.past('1 year'), null, 'Leiden', null, false),
	('pgtap-clean-weekly', 'online', 'published', 'Elke maandag', now() - interval '3 years', null, 'Discord', null, true),
	('pgtap-clean-con-past', 'con', 'published', 'Oude con', pg_temp.past('1 year') - interval '8 hours', pg_temp.past('1 year'), 'Utrecht', null, false),
	('pgtap-clean-con-inside', 'con', 'published', 'Recente con', pg_temp.inside('1 year') - interval '8 hours', pg_temp.inside('1 year'), 'Utrecht', null, false);

insert into public.signups (event_id, member_id, status)
values
	(pg_temp.event_id('pgtap-clean-upcoming'), pg_temp.member_id('cl_old'), 'signed_up'),
	(pg_temp.event_id('pgtap-clean-upcoming'), pg_temp.member_id('cl_waiter'), 'waitlist'),
	(pg_temp.event_id('pgtap-clean-past'), pg_temp.member_id('cl_fresh'), 'signed_up'),
	(pg_temp.event_id('pgtap-clean-past'), pg_temp.member_id('cl_waiter'), 'waitlist'),
	(pg_temp.event_id('pgtap-clean-inside'), pg_temp.member_id('cl_fresh'), 'signed_up'),
	(pg_temp.event_id('pgtap-clean-inside'), pg_temp.member_id('cl_gone'), 'signed_up'),
	(pg_temp.event_id('pgtap-clean-no-end'), pg_temp.member_id('cl_fresh'), 'signed_up'),
	(pg_temp.event_id('pgtap-clean-weekly'), pg_temp.member_id('cl_fresh'), 'signed_up');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, starts_at::date, '10:00', '17:00' from public.events where slug in ('pgtap-clean-con-past', 'pgtap-clean-con-inside');

insert into public.staff (event_id, member_id)
values
	(pg_temp.event_id('pgtap-clean-con-past'), pg_temp.member_id('cl_fresh')),
	(pg_temp.event_id('pgtap-clean-con-inside'), pg_temp.member_id('cl_fresh')),
	(pg_temp.event_id('pgtap-clean-con-inside'), pg_temp.member_id('cl_gone'));

-- Scans: one two years and a day old, one a day inside two years, and a recent one of the member who will be forgotten.
insert into public.scans (event_id, day_id, member_id, is_first_visit, scanned_at)
select event.id, day.id, pg_temp.member_id(person.handle), true, person.scanned_at
from (
	values
		('pgtap-clean-con-past', 'cl_fresh', pg_temp.past('2 years')),
		('pgtap-clean-con-inside', 'cl_fresh', pg_temp.inside('2 years')),
		('pgtap-clean-con-inside', 'cl_gone', now() - interval '1 month')
) as person (slug, handle, scanned_at)
join public.events as event on event.slug = person.slug
join public.con_edition_days as day on day.event_id = event.id;

-- Surveys: one closed a year and a day ago, one a day less than a year ago, each with an answer from an account, one
-- with a Discord name, and who took part; the second also answered by the member who will be forgotten.
insert into public.surveys (title, closes_on)
values
	('Pgtap oude enquête', (pg_temp.today() - interval '1 year' - interval '1 day')::date),
	('Pgtap recente enquête', (pg_temp.today() - interval '1 year' + interval '1 day')::date);

insert into public.survey_responses (survey_id, mode, member_id, discord_handle)
select survey.id, answer.mode::public.survey_fill_mode, pg_temp.member_id(answer.handle), answer.discord_handle
from public.surveys as survey
cross join (
	values ('account', 'cl_fresh', null), ('discord_name', null, 'pgtap_name')
) as answer (mode, handle, discord_handle)
where survey.title like 'Pgtap %';

insert into public.survey_responses (survey_id, mode, member_id)
select id, 'account', pg_temp.member_id('cl_gone') from public.surveys where title = 'Pgtap recente enquête';

insert into public.survey_participants (survey_id, member_id)
select id, pg_temp.member_id('cl_fresh') from public.surveys where title like 'Pgtap %';

-- The contact form and the mail: past two years and a day inside them. The old conversation holds a mail and the
-- team's answer to it, with an attachment.
insert into public.form_messages (topic, page, name, email, subject, message, created_at)
values
	('contact', '/contact/', 'Name Surname', 'old@pgtap.invalid', 'Oud', 'Hoi', pg_temp.past('2 years')),
	('contact', '/contact/', 'Name Surname', 'new@pgtap.invalid', 'Nieuw', 'Hoi', pg_temp.inside('2 years'));

insert into public.mailboxes (address) values ('pgtap-clean@dutchanimecommunity.nl');

insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
select 'in', mailbox.id, mail.message_id, mail.sender, mailbox.address, mail.subject, 'Hoi'
from public.mailboxes as mailbox
cross join (
	values ('<old@pgtap.invalid>', 'old@pgtap.invalid', 'Oude mail'), ('<new@pgtap.invalid>', 'new@pgtap.invalid', 'Nieuwe mail')
) as mail (message_id, sender, subject)
where mailbox.address = 'pgtap-clean@dutchanimecommunity.nl';

insert into public.mail_messages (direction, mailbox_id, conversation_id, from_address, to_address, subject, body, reply_to_mail_id)
select 'out', mail.mailbox_id, mail.conversation_id, 'pgtap-clean@dutchanimecommunity.nl', 'old@pgtap.invalid', 'Re: Oude mail', 'Hoi terug', mail.id
from public.mail_messages as mail
where mail.message_id = '<old@pgtap.invalid>';

insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, part)
select id, 'factuur.pdf', 'application/pdf', 1000, '2' from public.mail_messages where message_id = '<old@pgtap.invalid>';

update public.mail_conversations as conversation
set last_message_at = case when mail.message_id = '<old@pgtap.invalid>' then pg_temp.past('2 years') else pg_temp.inside('2 years') end
from public.mail_messages as mail
where mail.conversation_id = conversation.id and mail.message_id in ('<old@pgtap.invalid>', '<new@pgtap.invalid>');

-- Ko-fi: an income and a link past two years and a day inside them, and the forgotten member's link.
insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values
	('kofi', 'pgtap_old_supporter', 500, (pg_temp.today() - interval '2 years' - interval '1 day')::date, 'pgtap-clean-tx-1'),
	('kofi', 'pgtap_new_supporter', 700, (pg_temp.today() - interval '2 years' + interval '1 day')::date, 'pgtap-clean-tx-2');

insert into public.kofi_names (name, member_id, linked_at)
values
	('pgtap_old_supporter', pg_temp.member_id('cl_fresh'), pg_temp.past('2 years')),
	('pgtap_new_supporter', pg_temp.member_id('cl_in_server'), pg_temp.inside('2 years')),
	('pgtap_gone_supporter', pg_temp.member_id('cl_gone'), now() - interval '1 month');

-- Claims and costs: dated on the last day of the money year three years back (past) and two years back (inside); paid
-- today, rejected, an approved one three years old, and a paid one whose file is already gone. And the files.
insert into public.expense_claims (
	member_id, description, amount_cents, receipt_date, receipt_path, iban, account_holder, status, paid_at, rejection_reason
)
values
	(pg_temp.member_id('cl_fresh'), 'Pgtap oud betaald', 1000, pg_temp.year_end(3), 'pgtap/old-paid.jpg', 'NL91ABNA0417164300', 'Name Surname', 'paid', now() - interval '3 years', null),
	(pg_temp.member_id('cl_fresh'), 'Pgtap grens betaald', 1050, pg_temp.year_end(2), 'pgtap/edge-paid.jpg', 'NL91ABNA0417164300', 'Name Surname', 'paid', now() - interval '2 years', null),
	(pg_temp.member_id('cl_fresh'), 'Pgtap net betaald', 1100, pg_temp.today(), 'pgtap/new-paid.jpg', 'NL91ABNA0417164300', 'Name Surname', 'paid', now(), null),
	(pg_temp.member_id('cl_fresh'), 'Pgtap afgewezen', 1200, pg_temp.today(), 'pgtap/rejected.jpg', 'NL91ABNA0417164300', 'Name Surname', 'rejected', null, 'Geen bon'),
	(pg_temp.member_id('cl_fresh'), 'Pgtap goedgekeurd oud', 1300, pg_temp.year_end(3), 'pgtap/approved-old.jpg', 'NL91ABNA0417164300', 'Name Surname', 'approved', null, null),
	(pg_temp.member_id('cl_fresh'), 'Pgtap bon al weg', 1400, pg_temp.year_end(3), 'pgtap/gone.jpg', null, null, 'paid', now() - interval '3 years', null);

insert into public.costs (description, category, amount_cents, spent_on, paid_with, receipt_path)
values
	('Pgtap kosten oud', 'print', 500, pg_temp.year_end(3), 'cash', 'pgtap/cost-old.jpg'),
	('Pgtap kosten grens', 'print', 600, pg_temp.year_end(2), 'cash', 'pgtap/cost-edge.jpg'),
	('Pgtap kosten deelt oude bon', 'print', 700, pg_temp.year_end(2), 'cash', 'pgtap/shared.jpg');

-- A paid claim past its money year whose receipt a cost still inside its period shares.
insert into public.expense_claims (member_id, description, amount_cents, receipt_date, receipt_path, status, paid_at)
values (pg_temp.member_id('cl_fresh'), 'Pgtap oud gedeeld', 900, pg_temp.year_end(3), 'pgtap/shared.jpg', 'paid', now() - interval '3 years');

insert into storage.objects (bucket_id, name)
values
	('receipts', 'pgtap/old-paid.jpg'),
	('receipts', 'pgtap/edge-paid.jpg'),
	('receipts', 'pgtap/new-paid.jpg'),
	('receipts', 'pgtap/approved-old.jpg'),
	('receipts', 'pgtap/cost-old.jpg'),
	('receipts', 'pgtap/cost-edge.jpg'),
	('receipts', 'pgtap/shared.jpg'),
	('card-banners', pg_temp.member_id('cl_gone')::text || '/banner.webp'),
	('card-banners', pg_temp.member_id('cl_fresh')::text || '/banner.webp');

-- Moderation, given by the member whose site account goes. Three more people from Amelia's file: two who left the
-- server five years and a day ago (everything about them goes), one who left a day less than five years ago, and one
-- who left ten years ago with a ban that still holds. Old warns of someone still in the server stay, and so does what
-- is about the member who will be forgotten.
insert into public.members (discord_id, discord_name, discord_handle, rank, in_server, last_seen_at)
values
	('70000000000000012', 'Name Surname', 'cl_left_long', 'member', false, pg_temp.past('5 years')),
	('70000000000000013', 'Name Surname', 'cl_left_long_b', 'member', false, pg_temp.past('5 years')),
	('70000000000000014', 'Name Surname', 'cl_left_almost', 'member', false, pg_temp.inside('5 years')),
	('70000000000000015', 'Name Surname', 'cl_banned_long', 'member', false, now() - interval '10 years');

insert into public.warns (member_id, colour, reason, counts_until, created_at, given_by)
values
	(pg_temp.member_id('cl_in_server'), 'yellow', 'Pgtap in server', now() - interval '4 years', now() - interval '5 years', pg_temp.member_id('cl_old')),
	(pg_temp.member_id('cl_gone'), 'yellow', 'Pgtap vergeten', now() + interval '6 months', now() - interval '6 months', pg_temp.member_id('cl_old')),
	(pg_temp.member_id('cl_left_long'), 'red', 'Pgtap weg rood', now() - interval '6 years', now() - interval '8 years', pg_temp.member_id('cl_old')),
	(pg_temp.member_id('cl_left_almost'), 'yellow', 'Pgtap bijna weg', now() - interval '6 years', now() - interval '7 years', pg_temp.member_id('cl_old')),
	(pg_temp.member_id('cl_banned_long'), 'yellow', 'Pgtap gebanned', now() - interval '10 years', now() - interval '11 years', pg_temp.member_id('cl_old'));

insert into public.warns (member_id, colour, reason, counts_until, created_at, given_by, merged_into)
values (
	pg_temp.member_id('cl_left_long'), 'yellow', 'Pgtap weg geel', now() - interval '6 years', now() - interval '8 years',
	pg_temp.member_id('cl_old'), (select id from public.warns where reason = 'Pgtap weg rood')
);

insert into public.bans (member_id, reason, lifted_at)
values
	(pg_temp.member_id('cl_left_long'), 'Pgtap weg opgeheven', now() - interval '6 years'),
	(pg_temp.member_id('cl_in_server'), 'Pgtap opgeheven', now() - interval '1 day'),
	(pg_temp.member_id('cl_banned_long'), 'Pgtap staat', null);

insert into public.discord_actions (kind, discord_id, reason, warn_id, ban_id)
values
	('dm', '70000000000000012', 'Pgtap weg rood', (select id from public.warns where reason = 'Pgtap weg rood'), null),
	('ban', '70000000000000012', 'Pgtap weg opgeheven', null, (select id from public.bans where reason = 'Pgtap weg opgeheven')),
	('ban', '70000000000000015', 'Pgtap staat', null, (select id from public.bans where reason = 'Pgtap staat'));

insert into public.member_notes (member_id, body, written_by, created_at)
values
	(pg_temp.member_id('cl_left_long'), 'Pgtap notitie weg', pg_temp.member_id('cl_moderator'), now() - interval '8 years'),
	(pg_temp.member_id('cl_in_server'), 'Pgtap notitie in server', pg_temp.member_id('cl_moderator'), now() - interval '8 years');

-- Tickets closed five years and a day ago, one with only people who are gone and one with someone still in the server,
-- and one with only gone people closed a day less than five years ago.
insert into public.tickets (number, subject, closed_at)
values
	('pgtap-clean-1', 'Alleen weg', pg_temp.past('5 years')),
	('pgtap-clean-2', 'Met lid', pg_temp.past('5 years')),
	('pgtap-clean-3', 'Net binnen', pg_temp.inside('5 years'));

insert into public.ticket_participants (ticket_id, discord_id, name)
select ticket.id, person.discord_id, 'Name Surname'
from (
	values
		('pgtap-clean-1', '70000000000000012'),
		('pgtap-clean-1', '70000000000000013'),
		('pgtap-clean-2', '70000000000000012'),
		('pgtap-clean-2', '70000000000000007'),
		('pgtap-clean-3', '70000000000000012')
) as person (number, discord_id)
join public.tickets as ticket on ticket.number = person.number;

-- Links: between two gone people (pointing at the ticket that goes), and between a gone person and someone in the
-- server.
insert into public.member_links (member_id, other_member_id, kind, note, ticket_id, added_by, created_at)
values
	(pg_temp.member_id('cl_left_long'), pg_temp.member_id('cl_left_long_b'), 'fight', 'Pgtap beide weg', (select id from public.tickets where number = 'pgtap-clean-1'), pg_temp.member_id('cl_moderator'), now() - interval '8 years'),
	(pg_temp.member_id('cl_left_long'), pg_temp.member_id('cl_in_server'), 'fight', 'Pgtap een in server', null, pg_temp.member_id('cl_moderator'), now() - interval '8 years');

-- Notifications: read, unread, and unread a day past and a day inside their 30 days; the hourly counters; audit steps
-- three years and two years minus a minute old.
insert into public.notifications (member_id, kind, title, read_at, created_at)
values
	(pg_temp.member_id('cl_fresh'), 'events', 'Pgtap gelezen', now(), now()),
	(pg_temp.member_id('cl_fresh'), 'events', 'Pgtap ongelezen', null, now()),
	(pg_temp.member_id('cl_fresh'), 'events', 'Pgtap ongelezen oud', null, pg_temp.past('30 days')),
	(pg_temp.member_id('cl_fresh'), 'events', 'Pgtap ongelezen bijna oud', null, pg_temp.inside('30 days'));

insert into private.form_submissions_by_ip (ip_hash, created_at)
values (repeat('a', 64), now() - interval '2 hours'), (repeat('b', 64), now());

insert into private.survey_answers_by_ip (survey_id, ip_hash, created_at)
select id, repeat('a', 64), now() - interval '2 hours' from public.surveys where title = 'Pgtap recente enquête';

insert into public.audit_log (action, subject_member_id, details, created_at)
values
	('note_added', pg_temp.member_id('cl_in_server'), '{"pgtap": "old"}', now() - interval '3 years'),
	('note_added', pg_temp.member_id('cl_in_server'), '{"pgtap": "almost"}', now() - interval '2 years' + interval '1 minute');


-- ---------------------------------------------------------------------------------------------------
-- Who may run it (8)
-- ---------------------------------------------------------------------------------------------------

set local role authenticated;
select throws_ok($$ select private.remove_expired_data() $$, '42501', null, 'a signed-in member cannot run the clean-up');
-- The database refuses these calls before they run, so the member they name does not matter.
select throws_ok($$ select private.forget_member(1) $$, '42501', null, 'a signed-in member cannot forget anyone');
select throws_ok($$ select * from public.list_expired_files() $$, '42501', null, 'a signed-in member cannot list the files to remove');
reset role;

set local role service_role;
select throws_ok($$ select private.remove_expired_data() $$, '42501', null, 'the service role cannot run the clean-up');
select throws_ok($$ select private.forget_member(1) $$, '42501', null, 'the service role cannot forget anyone');
select throws_ok($$ select private.remove_site_account(1) $$, '42501', null, 'the service role cannot remove a site account');
select lives_ok($$ select * from public.list_expired_files() $$, 'the service role (remove-expired-files) lists the files to remove');
reset role;

set local role anon;
select throws_ok($$ select public.clear_removed_receipts() $$, '42501', null, 'a visitor cannot clear receipts');
reset role;


-- ---------------------------------------------------------------------------------------------------
-- What could block it, and the rules it relies on (5)
-- ---------------------------------------------------------------------------------------------------

-- A foreign key without a delete action into a table the clean-up deletes from, directly or through a cascade, would
-- stop every rule, every night. The members table is left out: there such a key keeps a forgotten member's row on
-- purpose (rule 19).
select is_empty(
	$$
		select format('%s.%s', constraint_row.conrelid::regclass, attribute.attname)
		from pg_constraint as constraint_row
		join pg_attribute as attribute on attribute.attrelid = constraint_row.conrelid and attribute.attnum = any (constraint_row.conkey)
		where constraint_row.contype = 'f'
			and constraint_row.confdeltype in ('a', 'r')
			and constraint_row.confrelid in (
				'public.signups'::regclass, 'public.staff'::regclass, 'public.staff_days'::regclass,
				'public.roster_entries'::regclass, 'public.roster_withdrawals'::regclass, 'public.packing_list'::regclass,
				'public.survey_participants'::regclass, 'public.form_messages'::regclass,
				'public.mail_conversations'::regclass, 'public.mail_messages'::regclass, 'public.mail_attachments'::regclass,
				'public.kofi_names'::regclass, 'public.warns'::regclass, 'public.discord_actions'::regclass,
				'public.bans'::regclass, 'public.member_notes'::regclass, 'public.tickets'::regclass,
				'public.ticket_participants'::regclass, 'public.member_links'::regclass, 'public.notifications'::regclass,
				'public.notification_preferences'::regclass, 'public.push_subscriptions'::regclass,
				'public.member_internal_roles'::regclass, 'public.audit_log'::regclass, 'auth.users'::regclass
			)
	$$,
	'nothing without a delete action points into a table the clean-up deletes from'
);

select throws_ok(
	format(
		$$ insert into public.expense_claims (member_id, description, amount_cents, receipt_date) values (%s, 'Pgtap zonder bon', 100, current_date) $$,
		pg_temp.member_id('cl_fresh')
	),
	'23514',
	null,
	'a claim that is not done cannot be without a receipt'
);
select throws_ok(
	$$ delete from public.audit_log where details ->> 'pgtap' = 'almost' $$,
	'42501',
	null,
	'an audit step not yet two years old cannot be removed'
);
select throws_ok(
	$$ update public.audit_log set details = '{}' where details ->> 'pgtap' = 'old' $$,
	'42501',
	null,
	'an old audit step still cannot be changed'
);
select throws_ok($$ truncate public.audit_log $$, '42501', null, 'the audit log still cannot be emptied');


-- ---------------------------------------------------------------------------------------------------
-- The files, before the run (2)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select bucket, path from public.list_expired_files() where path like 'pgtap/%' or bucket = 'card-banners' order by 1, 2 $$,
	format(
		$$ values ('card-banners', %L), ('receipts', 'pgtap/cost-old.jpg'), ('receipts', 'pgtap/old-paid.jpg') $$,
		pg_temp.member_id('cl_gone')::text || '/banner.webp'
	),
	'the files to remove: receipts past their money year that nothing still kept shares, and a banner without a site account'
);

select is(
	public.clear_removed_receipts(),
	1,
	'only a finished receipt past its money year whose file is gone loses its path'
);


-- ---------------------------------------------------------------------------------------------------
-- The run, as pg_cron runs it (2)
-- ---------------------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '', true);
create temporary table first_run as select private.remove_expired_data() as changed;
select ok((select changed is not null from first_run), 'the clean-up runs with nobody signed in');
select is(
	(select changed from first_run),
	jsonb_build_object(
		'site_accounts', 1, 'forgotten_members', 6, 'scans', 1, 'waiting_list', 1, 'signups', 2, 'staff', 1,
		'survey_answers', 2, 'survey_participants', 1, 'form_messages', 1, 'mail_conversations', 1,
		'kofi_names_on_incomes', 1, 'kofi_links', 1, 'bank_details', 4, 'claims', 3, 'warns', 2, 'bans', 1, 'notes', 1,
		'tickets', 1, 'member_links', 1, 'notifications', 2, 'form_counters', 1, 'survey_counters', 1, 'member_rows', 2,
		'audit_steps', 1
	),
	'the run says how many rows each rule changed'
);


-- ---------------------------------------------------------------------------------------------------
-- 1. Site accounts (4)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select
			auth_user_id is null,
			(select count(*)::integer from auth.users where id = 'e0000000-0000-4000-8000-000000000001'),
			discord_name,
			deleted_at is null,
			(select count(*)::integer from public.member_internal_roles where member_id = member.id)
		from public.members as member
		where discord_handle = 'cl_old'
	$$,
	$$ values (true, 0, 'Name Surname', true, 0) $$,
	'a site account not active for two years goes, Auth user and roles included; the person stays, with their name'
);
select results_eq(
	$$ select member.discord_handle, signup.status::text from public.signups as signup join public.members as member on member.id = signup.member_id where signup.event_id = pg_temp.event_id('pgtap-clean-upcoming') $$,
	$$ values ('cl_waiter', 'offered') $$,
	'their spot at an upcoming event goes and is offered to the waiting list'
);
select results_eq(
	$$ select discord_handle, auth_user_id is not null from public.members where discord_handle in ('cl_almost', 'cl_fresh', 'cl_never') order by 1 $$,
	$$ values ('cl_almost', true), ('cl_fresh', true), ('cl_never', true) $$,
	'a sign-in a day inside two years stays, so does an old sign-in with a fresh session, and an account without any sign-in'
);
select is(
	(select count(*)::integer from public.warns where given_by = pg_temp.member_id('cl_old')),
	4,
	'the warns the member gave stay with them (only those about someone gone five years go)'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Forgetting a member (4)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select discord_name, discord_handle, deleted_at is not null from public.members where discord_id = '70000000000000004' $$,
	$$ values ('Verwijderd lid', '', true) $$,
	'a member who left the server and was not seen for two years is forgotten; a warn that still counts keeps the row'
);
select is(
	(select count(*)::integer from public.members where discord_id = '70000000000000005'),
	0,
	'a forgotten member nothing refers to goes altogether'
);
select results_eq(
	$$ select discord_handle, deleted_at is null from public.members where discord_handle in ('cl_seen_almost', 'cl_in_server', 'cl_never_seen') order by 1 $$,
	$$ values ('cl_in_server', true), ('cl_never_seen', true), ('cl_seen_almost', true) $$,
	'someone seen a day inside two years, still in the server, or never seen stays'
);
select results_eq(
	$$
		select
			(select count(*)::integer from public.scans where member_id is null and scanned_at > now() - interval '1 year'),
			(select count(*)::integer from public.signups where member_id is null and event_id = pg_temp.event_id('pgtap-clean-inside')),
			(select count(*)::integer from public.survey_responses where mode = 'anonymous' and survey_id = (select id from public.surveys where title = 'Pgtap recente enquête')),
			(select count(*)::integer from public.staff where member_id = (select id from public.members where discord_id = '70000000000000004')),
			(select count(*)::integer from public.kofi_names where name = 'pgtap_gone_supporter')
	$$,
	$$ values (1, 1, 1, 0, 0) $$,
	'forgetting makes their scan, past sign-up and survey answer anonymous and removes their staff row and Ko-fi link'
);


-- ---------------------------------------------------------------------------------------------------
-- 3–6. Scans, sign-ups, staff, surveys (8)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select scanned_at < now() - interval '2 years', member_id is null from public.scans where member_id = pg_temp.member_id('cl_fresh') or scanned_at < now() - interval '2 years' order by 1 $$,
	$$ values (false, false), (true, true) $$,
	'a scan loses its member after two years; one a day inside keeps it'
);
select results_eq(
	$$ select status::text, member_id is null from public.signups where event_id = pg_temp.event_id('pgtap-clean-past') $$,
	$$ values ('signed_up', true) $$,
	'a year after an event, its waiting list goes and its sign-ups lose their member'
);
select is(
	(select member_id from public.signups where event_id = pg_temp.event_id('pgtap-clean-no-end')),
	null,
	'an event without an end counts from its start'
);
select is(
	(select count(*)::integer from public.signups where member_id = pg_temp.member_id('cl_fresh') and event_id in (pg_temp.event_id('pgtap-clean-inside'), pg_temp.event_id('pgtap-clean-weekly'))),
	2,
	'an event over a day less than a year ago and a weekly event keep their sign-ups'
);
select results_eq(
	$$ select event.slug from public.staff join public.events as event on event.id = staff.event_id where event.slug like 'pgtap-clean-con-%' order by 1 $$,
	$$ values ('pgtap-clean-con-inside') $$,
	'a year after a con, its staff goes; a con a day inside keeps it'
);
select results_eq(
	$$ select mode::text, member_id is null, discord_handle is null from public.survey_responses where survey_id = (select id from public.surveys where title = 'Pgtap oude enquête') $$,
	$$ values ('anonymous', true, true), ('anonymous', true, true) $$,
	'a year after a survey closed, its answers stay but become anonymous'
);
select results_eq(
	$$ select survey.title from public.survey_participants as participant join public.surveys as survey on survey.id = participant.survey_id where survey.title like 'Pgtap %' $$,
	$$ values ('Pgtap recente enquête') $$,
	'a year after a survey closed, who took part goes'
);
select results_eq(
	$$ select mode::text from public.survey_responses where survey_id = (select id from public.surveys where title = 'Pgtap recente enquête') and mode <> 'anonymous' order by 1 $$,
	$$ values ('account'), ('discord_name') $$,
	'a survey closed a day less than a year ago keeps its answers as they are'
);


-- ---------------------------------------------------------------------------------------------------
-- 7–10. Contact form, mail, Ko-fi, claims (7)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select subject from public.form_messages where email like '%@pgtap.invalid' $$,
	$$ values ('Nieuw') $$,
	'a contact form message goes after two years; one a day inside stays'
);
select results_eq(
	$$
		select
			(select count(*)::integer from public.mail_messages where mailbox_id = (select id from public.mailboxes where address = 'pgtap-clean@dutchanimecommunity.nl')),
			(select count(*)::integer from public.mail_attachments where file_name = 'factuur.pdf'),
			(select count(*)::integer from public.mail_conversations where mailbox_id = (select id from public.mailboxes where address = 'pgtap-clean@dutchanimecommunity.nl'))
	$$,
	$$ values (1, 0, 1) $$,
	'a conversation goes two years after its last mail, with its mails, answer and attachments; one a day inside stays'
);
select results_eq(
	$$ select source, amount_cents from public.incomes where kofi_transaction_id like 'pgtap-clean-tx-%' order by kofi_transaction_id $$,
	$$ values ('Ko-fi', 500), ('pgtap_new_supporter', 700) $$,
	'a Ko-fi income keeps its amount but loses the supporter''s name after two years; one a day inside keeps it'
);
select results_eq(
	$$ select name from public.kofi_names where name like 'pgtap_%' order by 1 $$,
	$$ values ('pgtap_new_supporter') $$,
	'a Ko-fi name''s link to a member goes after two years; one a day inside stays'
);
select results_eq(
	$$ select description, iban is null from public.expense_claims where description in ('Pgtap afgewezen', 'Pgtap goedgekeurd oud', 'Pgtap grens betaald', 'Pgtap net betaald', 'Pgtap oud betaald') order by 1 $$,
	$$ values ('Pgtap afgewezen', true), ('Pgtap goedgekeurd oud', false), ('Pgtap grens betaald', true), ('Pgtap net betaald', true), ('Pgtap oud betaald', true) $$,
	'a paid or rejected claim loses its bank details; one approved and not yet paid keeps them'
);
select results_eq(
	$$ select description, member_id is null, amount_cents, receipt_path from public.expense_claims where description in ('Pgtap oud betaald', 'Pgtap grens betaald', 'Pgtap goedgekeurd oud', 'Pgtap bon al weg') order by 1 $$,
	$$ values
		('Pgtap bon al weg', true, 1400, null::text),
		('Pgtap goedgekeurd oud', false, 1300, 'pgtap/approved-old.jpg'),
		('Pgtap grens betaald', false, 1050, 'pgtap/edge-paid.jpg'),
		('Pgtap oud betaald', true, 1000, 'pgtap/old-paid.jpg')
	$$,
	'two years after its money year a finished claim loses its member and keeps its amount and a receipt whose file exists'
);
select results_eq(
	$$ select description, receipt_path from public.costs where description like 'Pgtap kosten %' order by 1 $$,
	$$ values ('Pgtap kosten deelt oude bon', 'pgtap/shared.jpg'), ('Pgtap kosten grens', 'pgtap/cost-edge.jpg'), ('Pgtap kosten oud', 'pgtap/cost-old.jpg') $$,
	'a cost keeps its receipt path while the file exists'
);


-- ---------------------------------------------------------------------------------------------------
-- 11–15. Moderation (6)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select reason from public.warns where reason like 'Pgtap %' order by 1 $$,
	$$ values ('Pgtap bijna weg'), ('Pgtap gebanned'), ('Pgtap in server'), ('Pgtap vergeten') $$,
	'warns stay while their member is in the server, banned, or left less than five years ago; also once they no longer count'
);
select results_eq(
	$$ select reason from public.discord_actions where reason like 'Pgtap %' $$,
	$$ values ('Pgtap staat') $$,
	'the Discord actions of a removed warn or ban go with it'
);
select results_eq(
	$$ select reason from public.bans where reason like 'Pgtap %' order by 1 $$,
	$$ values ('Pgtap opgeheven'), ('Pgtap staat') $$,
	'a lifted ban stays while its member is kept; a ban that holds always stays'
);
select results_eq(
	$$ select body from public.member_notes where body like 'Pgtap %' $$,
	$$ values ('Pgtap notitie in server') $$,
	'a note goes once its member left five years ago; one about someone in the server stays, however old'
);
select results_eq(
	$$ select number from public.tickets where number like 'pgtap-clean-%' order by 1 $$,
	$$ values ('pgtap-clean-2'), ('pgtap-clean-3') $$,
	'a ticket goes five years after it closed when nobody in it is kept; one with someone kept, or a day inside, stays'
);
select results_eq(
	$$
		select
			(select string_agg(note, ', ' order by note) from public.member_links where note like 'Pgtap %'),
			(select count(*)::integer from public.audit_log where action in ('note_removed', 'link_removed') and created_at > now() - interval '1 minute')
	$$,
	$$ values ('Pgtap een in server', 0) $$,
	'a link goes when both its members are gone five years, and the clean-up writes no step for a removed note or link'
);


-- ---------------------------------------------------------------------------------------------------
-- 16–18. Notifications, counters, the audit log (3)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select title from public.notifications where title like 'Pgtap %' order by title $$,
	$$ values ('Pgtap ongelezen'), ('Pgtap ongelezen bijna oud') $$,
	'a notification goes once it is read, and unread after 30 days; one a day younger stays'
);
select results_eq(
	$$
		select
			(select count(*)::integer from private.form_submissions_by_ip where ip_hash in (repeat('a', 64), repeat('b', 64))),
			(select count(*)::integer from private.survey_answers_by_ip where ip_hash = repeat('a', 64))
	$$,
	$$ values (1, 0) $$,
	'the hourly counters keep an hour'
);
select results_eq(
	$$ select details ->> 'pgtap' from public.audit_log where details ? 'pgtap' $$,
	$$ values ('almost') $$,
	'an audit step goes after two years; one just younger stays'
);


-- ---------------------------------------------------------------------------------------------------
-- A second run (1)
-- ---------------------------------------------------------------------------------------------------

select ok(
	(select bool_and(value::integer = 0) from jsonb_each_text(private.remove_expired_data())),
	'a second run right after changes nothing more'
);

select * from finish();
rollback;
