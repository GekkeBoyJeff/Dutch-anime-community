-- pgTAP tests for the survey after a con (migrations survey_after_a_con and put_survey_questions_on_pages): only Inhoud
-- with edit access makes it, and only for a con; it gets the fixed questions, each on a page of its own, with the con's
-- programme as choices, ready to send, and a con has at most one; nobody links a survey to an event by hand; sending it to who was scanned or to the con's staff reaches exactly them, and a survey
-- about no con cannot use those groups. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(18);

-- ---------------------------------------------------------------------------------------------------
-- Test people, two cons and a meetup, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9200000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-con-survey-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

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
		(5, 'cs_staff', 'stand_staff')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'cs_editor';

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-con-survey-winter', 'con', 'published', 'Pgtap con winter', now() - interval '2 days', now() - interval '1 day', 'Jaarbeurs Utrecht'),
	('pgtap-con-survey-zomer', 'con', 'published', 'Pgtap con zomer', now() - interval '9 days', now() - interval '8 days', 'Jaarbeurs Utrecht'),
	('pgtap-con-survey-meetup', 'meetup', 'published', 'Pgtap meetup', now() - interval '3 days', now() - interval '3 days' + interval '2 hours', 'Den Haag');

insert into public.programme_items (event_id, starts_at, duration_minutes, title)
select event.id, part.starts_at::time, 60, part.title
from (values ('11:00', 'Fotobooth'), ('14:00', 'Anime Music Quiz')) as part (starts_at, title)
cross join public.events as event
where event.slug = 'pgtap-con-survey-winter';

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

-- What is wrong with the survey of this con, as send_survey() would find it.
create function pg_temp.problem_of(event_slug text)
returns text
language sql
security definer
as $$
	select private.find_survey_problem(pages) from public.surveys where id = pg_temp.survey_of(event_slug);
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
-- Making it: Inhoud with edit access, for a con only, once per con
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_event_manager');
select throws_ok(
	format($$ select public.create_con_survey(%s) $$, pg_temp.event_id('pgtap-con-survey-winter')),
	'42501', null, 'an event manager without Inhoud makes no survey'
);

select pg_temp.sign_in('cs_editor');
select throws_ok(
	format($$ select public.create_con_survey(%s) $$, pg_temp.event_id('pgtap-con-survey-meetup')),
	'23514', null, 'the survey after a con is only for a con'
);
select lives_ok(
	format($$ select public.create_con_survey(%s) $$, pg_temp.event_id('pgtap-con-survey-winter')),
	'the redactie makes the survey after a con'
);
select is(
	(select title || ' · ' || status::text from public.surveys where id = pg_temp.survey_of('pgtap-con-survey-winter')),
	'Hoe was Pgtap con winter? · draft',
	'it is a concept named after the con'
);
select is(
	(select closes_on from public.surveys where id = pg_temp.survey_of('pgtap-con-survey-winter')),
	(now() at time zone 'Europe/Amsterdam')::date + 7,
	'it closes a week from today'
);
select results_eq(
	format(
		$$
			select question.value ->> 'kind', question.value ->> 'title', question.value -> 'items', (question.value ->> 'isRequired')::boolean
			from public.surveys as survey
			cross join jsonb_array_elements(survey.pages) with ordinality as page (value, place)
			cross join jsonb_array_elements(page.value -> 'questions') as question (value)
			where survey.id = %s
			order by page.place
		$$,
		pg_temp.survey_of('pgtap-con-survey-winter')
	),
	$$ values
		('single', 'Vond je de stand leuk?', '["Ja", "Neutraal", "Nee"]'::jsonb, true),
		('multiple', 'Wat deed je bij de stand?', '["Fotobooth", "Anime Music Quiz", "Even hoi gezegd", "Niets"]'::jsonb, true),
		('single', 'Kom je volgend jaar weer?', '["Ja", "Misschien", "Nee"]'::jsonb, true),
		('open', 'Wat kan beter?', '[]'::jsonb, false) $$,
	'it has the fixed questions, with the con''s programme as what you could do at the stand'
);
select is(
	(select jsonb_array_length(pages) from public.surveys where id = pg_temp.survey_of('pgtap-con-survey-winter')),
	4, 'each question is on a page of its own'
);
select is(
	pg_temp.problem_of('pgtap-con-survey-winter'),
	null::text, 'and nothing is wrong with it, so it can be sent'
);
select is(
	public.create_con_survey(pg_temp.event_id('pgtap-con-survey-winter')),
	pg_temp.survey_of('pgtap-con-survey-winter'),
	'asking again gives the same survey: a con has one'
);
select throws_ok(
	format(
		$$ insert into public.surveys (title, event_id) values ('Zelf gekoppeld', %s) $$,
		pg_temp.event_id('pgtap-con-survey-zomer')
	),
	'42501', null, 'nobody links a survey to an event by hand'
);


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

select lives_ok(
	format(
		$$ select public.send_survey(public.create_con_survey(%s), 'con_staff') $$,
		pg_temp.event_id('pgtap-con-survey-zomer')
	),
	'the redactie sends the survey of another con to its staff'
);
select is(pg_temp.pushes('cs_staff', 'pgtap-con-survey-zomer'), 1, 'the con''s staff gets the push');
select is(pg_temp.pushes('cs_scanned', 'pgtap-con-survey-zomer'), 0, 'someone not on that staff does not');

insert into public.surveys (title, pages)
values ('Pgtap los', '[{"key": "p1", "title": "", "questions": [{"key": "q1", "kind": "open", "title": "Iets?", "isRequired": true, "items": [], "followUps": []}]}]');
select throws_ok(
	$$ select public.send_survey((select id from public.surveys where title = 'Pgtap los'), 'scanned') $$,
	'23514', null, 'a survey about no con cannot go to who was scanned'
);

select * from finish();

rollback;
