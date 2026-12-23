-- pgTAP tests for the survey after a con (migrations survey_after_a_con, put_survey_questions_on_pages,
-- replace_con_survey_template_with_copy and count_a_cons_staff): the fixed template is gone, and Inhoud with edit access
-- makes the survey of a con as any other, a copy of an earlier one, linked to the con in the same insert; only to a con
-- it can see, at most one per con, and the link never changes afterwards. The redactie counts a con's staff without
-- reading it, and nobody without Inhoud counts it. Sending it to who was scanned or to the con's staff reaches exactly
-- them, and a survey about no con cannot use those groups. Everything runs in one transaction that is rolled back at
-- the end.

begin;

select plan(22);

-- ---------------------------------------------------------------------------------------------------
-- Test people, two cons, a con that is still a draft and a meetup, created as the database owner so RLS does not get in
-- the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9200000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-con-survey-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7920000000000000' || person.number,
	('e9200000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'cs_editor', 'stand_staff'),
		(2, 'cs_event_manager', 'event_manager'),
		(3, 'cs_scanned', 'member'),
		(4, 'cs_not_scanned', 'member'),
		(5, 'cs_staff', 'stand_staff'),
		(6, 'cs_web_developer', 'stand_staff')
) as person (number, handle, rank);

-- The redactie edits Inhoud and Evenementen; a web developer edits Inhoud only, so reads no con that is a concept.
insert into public.member_internal_roles (member_id, internal_role)
select id, role.internal_role::public.internal_role
from public.members
join (values ('cs_editor', 'editor'), ('cs_web_developer', 'web_developer')) as role (handle, internal_role)
	on role.handle = discord_handle;

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-con-survey-winter', 'con', 'published', 'Pgtap con winter', now() - interval '2 days', now() - interval '1 day', 'Jaarbeurs Utrecht'),
	('pgtap-con-survey-zomer', 'con', 'published', 'Pgtap con zomer', now() - interval '9 days', now() - interval '8 days', 'Jaarbeurs Utrecht'),
	('pgtap-con-survey-meetup', 'meetup', 'published', 'Pgtap meetup', now() - interval '3 days', now() - interval '3 days' + interval '2 hours', 'Den Haag'),
	('pgtap-con-survey-draft', 'con', 'concept', 'Pgtap con in de maak', now() + interval '30 days', now() + interval '31 days', 'Jaarbeurs Utrecht');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (now() - interval '2 days')::date, '10:00', '18:00' from public.events where slug = 'pgtap-con-survey-winter';

insert into public.scans (event_id, day_id, member_id, is_first_visit)
select day.event_id, day.id, member.id, true
from public.con_edition_days as day
join public.events as event on event.id = day.event_id and event.slug = 'pgtap-con-survey-winter'
cross join public.members as member
where member.discord_handle = 'cs_scanned';

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-con-survey-zomer' and member.discord_handle = 'cs_staff';

-- The same con's staff also holds a member without an account and a name without one: neither can get a push.
insert into public.members (discord_id, discord_name, discord_handle, rank)
values ('79200000000000007', 'Name Surname 7', 'cs_staff_without_account', 'member');

insert into public.staff (event_id, member_id, name)
select event.id, member.id, null
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-con-survey-zomer' and member.discord_handle = 'cs_staff_without_account'
union all
select event.id, null, 'Iemand van de organisatie'
from public.events as event
where event.slug = 'pgtap-con-survey-zomer';

-- An earlier survey to copy: "Over jou" with a yes-or-no question, and "De stand", which only those who said Ja see,
-- with an open question and a follow-up question when it is filled in.
insert into public.surveys (title, pages)
values ('Pgtap vorige editie', '[
	{"key": "about-you", "title": "Over jou", "questions": [
		{"key": "was-there", "kind": "yes_no", "title": "Was je bij de stand?", "isRequired": true, "items": ["Ja", "Nee"], "followUps": []}
	]},
	{"key": "stand", "title": "De stand", "rule": {"conditions": [{"questionKey": "was-there", "operator": "is", "values": [0]}]}, "questions": [
		{"key": "better", "kind": "open", "title": "Wat kan beter?", "isRequired": false, "items": [], "isLong": true, "maxLength": 2000, "followUps": [
			{"key": "mail", "kind": "yes_no", "title": "Mogen we je mailen?", "isRequired": false, "items": ["Ja", "Nee"], "showWhen": {"operator": "filled", "values": []}}
		]}
	]}
]');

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

-- The ids of test rows. Security definer, so they are found whoever is signed in.
create function pg_temp.event_id(event_slug text)
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = event_slug;
$$;

create function pg_temp.survey_of(event_slug text)
returns bigint
language sql
security definer
as $$
	select survey.id from public.surveys as survey join public.events as event on event.id = survey.event_id where event.slug = event_slug;
$$;

-- How many survey notifications a test person has, about the survey of this con.
create function pg_temp.pushes(handle text, event_slug text)
returns integer
language sql
security definer
as $$
	select count(*)::integer
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle
		and notification.kind = 'surveys'
		and notification.href = '/enquete/?id=' || pg_temp.survey_of(event_slug);
$$;


-- ---------------------------------------------------------------------------------------------------
-- Making it: Inhoud with edit access, as a copy, for a con only, once per con
-- ---------------------------------------------------------------------------------------------------

-- What "Kopie maken" inserts: the earlier survey's pages under its title with " (kopie)", linked to the con.
create function pg_temp.copy_for(event_slug text)
returns text
language sql
as $$
	select format(
		$copy$ insert into public.surveys (title, event_id, pages) select title || ' (kopie)', %s, pages from public.surveys where title = 'Pgtap vorige editie' $copy$,
		pg_temp.event_id(event_slug)
	);
$$;

select hasnt_function('public', 'create_con_survey', array['bigint'], 'the fixed questions after a con are gone');

-- Without Inhoud the earlier survey cannot be read, so this one starts blank.
select pg_temp.sign_in('cs_event_manager');
select throws_ok(
	format($$ insert into public.surveys (title, event_id) values ('Nieuwe enquête', %s) $$, pg_temp.event_id('pgtap-con-survey-winter')),
	'42501', null, 'an event manager without Inhoud makes no survey'
);

select pg_temp.sign_in('cs_web_developer');
select throws_ok(
	pg_temp.copy_for('pgtap-con-survey-draft'),
	'42501', null, 'Inhoud without the event team links no survey to a con that is still a concept'
);

select pg_temp.sign_in('cs_editor');
select throws_ok(
	pg_temp.copy_for('pgtap-con-survey-meetup'),
	'42501', null, 'the survey after a con is only for a con'
);
select lives_ok(
	pg_temp.copy_for('pgtap-con-survey-winter'),
	'the redactie makes the survey after a con as a copy, linked to the con'
);
select is(
	(select closes_on from public.surveys where id = pg_temp.survey_of('pgtap-con-survey-winter')),
	current_date + 14,
	'it closes in 14 days'
);
select throws_ok(
	pg_temp.copy_for('pgtap-con-survey-winter'),
	'23505', null, 'a con has one survey'
);
select throws_ok(
	format(
		$$ update public.surveys set event_id = %s where id = %s $$,
		pg_temp.event_id('pgtap-con-survey-zomer'),
		pg_temp.survey_of('pgtap-con-survey-winter')
	),
	'42501', null, 'a survey stays about the con it was made for'
);


-- ---------------------------------------------------------------------------------------------------
-- Counting a con's staff, for "De staff" in "Enquête versturen"
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_web_developer');
select is(
	public.count_staff(pg_temp.event_id('pgtap-con-survey-zomer')),
	1, 'Inhoud counts the members on a con''s staff who have an account'
);
select is(
	(select count(*)::integer from public.staff where event_id = pg_temp.event_id('pgtap-con-survey-zomer')),
	0, 'without reading who they are'
);
select is(public.count_staff(pg_temp.event_id('pgtap-con-survey-winter')), 0, 'a con without staff counts none');

select pg_temp.sign_in('cs_event_manager');
select throws_ok(
	format($$ select public.count_staff(%s) $$, pg_temp.event_id('pgtap-con-survey-zomer')),
	'42501', null, 'without Inhoud, even the event team counts no staff'
);
select pg_temp.sign_in('cs_editor');


-- ---------------------------------------------------------------------------------------------------
-- Sending it to who was scanned, or to the con's staff
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	format($$ select public.send_survey(%s, 'scanned') $$, pg_temp.survey_of('pgtap-con-survey-winter')),
	'the redactie sends it to who was scanned at the stand'
);
select is(pg_temp.pushes('cs_scanned', 'pgtap-con-survey-winter'), 1, 'who was scanned gets the push');
select is(pg_temp.pushes('cs_not_scanned', 'pgtap-con-survey-winter'), 0, 'who was not scanned does not');
select is(pg_temp.pushes('cs_staff', 'pgtap-con-survey-winter'), 0, 'nor does staff that was not scanned');

select lives_ok(pg_temp.copy_for('pgtap-con-survey-zomer'), 'the redactie makes the survey of another con');
select lives_ok(
	format($$ select public.send_survey(%s, 'con_staff') $$, pg_temp.survey_of('pgtap-con-survey-zomer')),
	'and sends it to its staff'
);
select is(pg_temp.pushes('cs_staff', 'pgtap-con-survey-zomer'), 1, 'the con''s staff gets the push');
select is(
	(select audience_count from public.surveys where id = pg_temp.survey_of('pgtap-con-survey-zomer')),
	public.count_staff(pg_temp.event_id('pgtap-con-survey-zomer')),
	'and keeps as many as count_staff counted'
);
select is(pg_temp.pushes('cs_scanned', 'pgtap-con-survey-zomer'), 0, 'someone not on that staff does not');

insert into public.surveys (title, pages)
values ('Pgtap los', '[{"key": "p1", "title": "", "questions": [{"key": "q1", "kind": "open", "title": "Iets?", "isRequired": true, "items": [], "followUps": []}]}]');
select throws_ok(
	$$ select public.send_survey((select id from public.surveys where title = 'Pgtap los'), 'scanned') $$,
	'23514', null, 'a survey about no con cannot go to who was scanned'
);

select * from finish();

rollback;
