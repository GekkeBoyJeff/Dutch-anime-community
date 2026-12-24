-- pgTAP tests for migration web_developer_column_and_more_logs: only the oyabun changes what the web_developer role
-- opens, a claim marked paid and an event published each write a log row, and Beheer reads those rows. Everything
-- runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(9);

select pg_temp.make_member('logs_head', 'head_yakuza');
select pg_temp.make_member('logs_oyabun', 'oyabun');
select pg_temp.make_member('logs_claimant', 'stand_staff');

-- The web_developer cell of Inhoud, its access now, an approved claim and a concept event, made before anyone signs in.
create temporary table fixtures as
select
	(select id from public.module_access where internal_role = 'web_developer' and module = 'content') as web_content,
	(select access::text from public.module_access where internal_role = 'web_developer' and module = 'content') as web_content_access;
grant select on fixtures to authenticated;

insert into public.expense_claims (member_id, description, amount_cents, receipt_date, receipt_path, status)
select id, 'Tape voor de stand', 1250, current_date, id || '/bon.jpg', 'approved'
from public.members where discord_handle = 'logs_claimant';

insert into public.events (slug, kind, status, name, starts_at, place)
values ('pgtap-logs-meetup', 'meetup', 'concept', 'Pgtap meetup', now() + interval '7 days', 'Den Haag');


-- ---------------------------------------------------------------------------------------------------
-- The web_developer column (4)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('logs_head');
select throws_ok(
	$$ select public.save_module_access(jsonb_build_array(jsonb_build_object('id', (select web_content from fixtures), 'access', 'read'))) $$,
	'42501',
	'save_module_access: only the oyabun changes what web_developer opens',
	'the hoofd yakuza does not change what web_developer opens'
);
select lives_ok(
	$$ select public.save_module_access(jsonb_build_array(jsonb_build_object('id', (select web_content from fixtures), 'access', (select web_content_access from fixtures)))) $$,
	'saving a web_developer cell unchanged is fine for the hoofd yakuza'
);

select pg_temp.sign_in('logs_oyabun');
select lives_ok(
	$$ select public.save_module_access(jsonb_build_array(jsonb_build_object('id', (select web_content from fixtures), 'access', 'read'))) $$,
	'the oyabun changes what web_developer opens'
);

select pg_temp.sign_out();
select is(
	(select access::text from public.module_access where id = (select web_content from fixtures)),
	'read',
	'the web_developer cell has its new access'
);


-- ---------------------------------------------------------------------------------------------------
-- A paid claim and a published event in the log (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('logs_head');
select lives_ok(
	$$ select public.mark_expense_claims_paid(array(select id from public.expense_claims where description = 'Tape voor de stand')) $$,
	'the hoofd yakuza marks the claim paid'
);
select lives_ok(
	$$ update public.events set status = 'published' where slug = 'pgtap-logs-meetup' $$,
	'the hoofd yakuza publishes the event'
);

-- Read as the hoofd yakuza: Beheer reads every step.
select is(
	(
		select actor.discord_handle || ' ' || subject.discord_handle || ' ' || (entry.details ->> 'amount_cents')
		from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		join public.members as subject on subject.id = entry.subject_member_id
		where entry.action = 'expense_claim_paid' and entry.details ->> 'description' = 'Tape voor de stand'
	),
	'logs_head logs_claimant 1250',
	'a paid claim writes a log row with who paid it, whose claim it was and the amount'
);
select is(
	(
		select actor.discord_handle || ' ' || (entry.details ->> 'name')
		from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		where entry.action = 'event_published' and entry.details ->> 'slug' = 'pgtap-logs-meetup'
	),
	'logs_head Pgtap meetup',
	'a published event writes a log row with who published it and its name'
);

update public.events set name = 'Pgtap meetup, nieuwe naam' where slug = 'pgtap-logs-meetup';

select pg_temp.sign_out();
select is(
	(select count(*)::int from public.audit_log where action = 'event_published' and details ->> 'slug' = 'pgtap-logs-meetup'),
	1,
	'changing a published event writes no second publish row'
);

select * from finish();

rollback;
