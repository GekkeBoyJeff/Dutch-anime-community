-- pgTAP tests for Enquêtes (migrations create_surveys and put_survey_questions_on_pages): who reads and writes surveys
-- and their pages; that a draft is Inhoud's alone and a sent survey no longer changes; that sending refuses pages that
-- are not right, opens the survey, notifies the audience, keeps who it went to and logs it; that each kind of question
-- takes a right answer and refuses a wrong one; that the rules decide which pages and follow-up questions show, that
-- only what showed is required and kept; that an anonymous response is never linked to the member; that Inhoud with
-- read access reads the numbers and the open answers without names and never a response; that the results and the
-- open answers take filters; that each member answers once (account mode changes its own answers instead); that a
-- visitor without an account reads a sent survey, answers anonymously or with a typed Discord name, and is held to 20
-- answers per internet address; and that a closed survey refuses answers. Everything runs in one transaction that is
-- rolled back at the end.

begin;

select plan(132);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e8000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-surveys-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, in_server)
select '7800000000000000' || person.number,
	('e8000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank,
	true
from (
	values
		(1, 'sv_member', 'member'),
		(2, 'sv_member_two', 'member'),
		(3, 'sv_yakuza', 'yakuza'),
		(4, 'sv_editor', 'stand_staff'),
		(5, 'sv_event_manager', 'event_manager'),
		(6, 'sv_member_three', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'sv_editor';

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

-- Acts as a visitor without an account (the anon role), coming from the given internet address, the way PostgREST
-- passes it on in request.headers.
create function pg_temp.visit_from(ip text)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '{"role": "anon"}', true);
	perform set_config('request.headers', json_build_object('x-forwarded-for', ip || ', 10.0.0.1')::text, true);
	set local role anon;
end;
$$;

-- The ids of test rows. Security definer, so they find the row whoever is signed in; RLS would hide it from most.
create function pg_temp.survey_id(survey_title text default 'Pgtap enquête')
returns bigint
language sql
security definer
as $$
	select id from public.surveys where title = survey_title;
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- The staff count as the database owner sees it, to compare count_staff() and the audience count with.
create function pg_temp.staff_count()
returns integer
language sql
security definer
as $$
	select count(*)::integer from public.members where rank <> 'member' and auth_user_id is not null;
$$;

-- The stored answers of the one response filled in this way, as the database owner sees them.
create function pg_temp.stored_answers(fill_mode public.survey_fill_mode)
returns jsonb
language sql
security definer
as $$
	select answers from public.survey_responses where survey_id = pg_temp.survey_id() and mode = fill_mode;
$$;

-- The survey's four pages:
--   1  one choice with "Iets anders" (whose follow-up asks "Wat dan?"), and yes or no;
--   2  only when the answer on page 1 is Ja, else on to page 4: a score up to 10 (whose follow-up asks what can be
--      better after a 1 or a 2), and several choices, at most two;
--   3  a list, not required;
--   4  an open question of at most 20 characters, not required.
create function pg_temp.pages()
returns jsonb
language sql
as $$
	select '[
		{"key": "p1", "title": "Jij", "questions": [
			{"key": "q-single", "kind": "single", "title": "Welke meetup?", "isRequired": true,
				"items": ["Spelletjesmiddag", "Karaoke", "Picknick"], "hasOther": true,
				"followUps": [
					{"key": "f-why", "kind": "open", "title": "Wat dan?", "isRequired": true, "items": [],
						"showWhen": {"operator": "is", "values": [3]}}
				]},
			{"key": "q-yes", "kind": "yes_no", "title": "Kom je weer?", "isRequired": true, "items": ["Ja", "Nee"],
				"followUps": []}
		]},
		{"key": "p2", "title": "De meetup", "rule": {"conditions": [{"questionKey": "q-yes", "operator": "is", "values": [0]}],
			"otherwisePageKey": "p4"}, "questions": [
			{"key": "q-rating", "kind": "rating", "title": "Hoe was het?", "isRequired": true, "items": [], "scaleMax": 10,
				"followUps": [
					{"key": "f-better", "kind": "open", "title": "Wat kan beter?", "isRequired": true, "items": [],
						"showWhen": {"operator": "is", "values": [1, 2]}}
				]},
			{"key": "q-multiple", "kind": "multiple", "title": "Welke dagen?", "isRequired": true,
				"items": ["Vrijdag", "Zaterdag", "Zondag"], "maxChoices": 2, "followUps": []}
		]},
		{"key": "p3", "title": "Waar", "questions": [
			{"key": "q-list", "kind": "list", "title": "Welke provincie?", "isRequired": false,
				"items": ["Groningen", "Utrecht", "Limburg"], "hasSearch": true, "followUps": []}
		]},
		{"key": "p4", "title": "Tot slot", "questions": [
			{"key": "q-open", "kind": "open", "title": "Nog een idee?", "isRequired": false, "items": [], "maxLength": 20,
				"followUps": []}
		]}
	]'::jsonb;
$$;

-- Answers that say Ja on page 1, so every page shows: a choice, Ja, an 8, two days ticked as three (one twice), a
-- province and the given open text; with change laid over them.
create function pg_temp.yes_answers(open_text text default 'Een idee', change jsonb default '{}')
returns jsonb
language sql
as $$
	select jsonb_build_object(
		'q-single', 1,
		'q-yes', 0,
		'q-rating', 8,
		'q-multiple', jsonb_build_array(2, 0, 2),
		'q-list', 2,
		'q-open', open_text
	) || change;
$$;

-- Answers that say Nee on page 1, so pages 2 and 3 do not show: a choice and the open text.
create function pg_temp.no_answers(open_text text)
returns jsonb
language sql
as $$
	select jsonb_build_object('q-single', 1, 'q-yes', 1, 'q-open', open_text);
$$;


-- ---------------------------------------------------------------------------------------------------
-- RLS is on, and an anonymous response has nothing to join on (4)
-- ---------------------------------------------------------------------------------------------------

select ok(
	(select bool_and(relrowsecurity) from pg_class where oid in (
		'public.surveys'::regclass, 'public.survey_participants'::regclass, 'public.survey_responses'::regclass
	)),
	'RLS is on for every survey table'
);
select is(
	(select array_agg(column_name::text order by column_name::text) from information_schema.columns
	where table_schema = 'public' and table_name = 'survey_participants'),
	array['member_id', 'survey_id'],
	'a participation holds only the survey and the member: no time, no response'
);
select is(
	(select array_agg(column_name::text order by column_name::text) from information_schema.columns
	where table_schema = 'public' and table_name = 'survey_responses'),
	array['answers', 'discord_handle', 'id', 'member_id', 'mode', 'survey_id'],
	'a response holds no time and no sequence number, and its answers no day or duration'
);
select is(
	(select column_default from information_schema.columns
	where table_schema = 'public' and table_name = 'survey_responses' and column_name = 'id'),
	'gen_random_uuid()', 'a response id is random (version 4), so it holds no time'
);


-- ---------------------------------------------------------------------------------------------------
-- The helpers: the answers a question can have, a condition, the pages a member saw, the length in the push (8)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select test.place, array(
			select answer_place from private.list_survey_answer_places(test.question) as answer_place order by answer_place
		)
		from (
			values
				(1, '{"kind": "single", "items": ["Ja", "Nee", "Misschien"], "hasOther": true}'::jsonb),
				(2, '{"kind": "multiple", "items": ["Vrijdag", "Zaterdag"]}'::jsonb),
				(3, '{"kind": "rating", "items": [], "scaleMax": 10}'::jsonb),
				(4, '{"kind": "open", "items": [], "maxLength": 20}'::jsonb)
		) as test (place, question)
		order by test.place
	$$,
	$$
		values (1, array[0, 1, 2, 3]), (2, array[0, 1]), (3, array[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), (4, array[]::integer[])
	$$,
	'an answer is the place of a choice with "Iets anders" last, or a score; an open question has none'
);

select results_eq(
	$$
		select test.place, private.is_survey_condition_met(test.answer, test.condition)
		from (
			values
				(1, '2'::jsonb, '{"operator": "is", "values": [1, 2]}'::jsonb),
				(2, '3'::jsonb, '{"operator": "is", "values": [1, 2]}'::jsonb),
				(3, null::jsonb, '{"operator": "is", "values": [1]}'::jsonb),
				(4, '[0, 2]'::jsonb, '{"operator": "is", "values": [2]}'::jsonb),
				(5, '[0, 2]'::jsonb, '{"operator": "is", "values": [1]}'::jsonb),
				(6, '2'::jsonb, '{"operator": "is_not", "values": [1]}'::jsonb),
				(7, '1'::jsonb, '{"operator": "is_not", "values": [1]}'::jsonb),
				(8, null::jsonb, '{"operator": "is_not", "values": [1]}'::jsonb),
				(9, '[0, 2]'::jsonb, '{"operator": "is_not", "values": [1]}'::jsonb),
				(10, '"tekst"'::jsonb, '{"operator": "filled", "values": []}'::jsonb),
				(11, null::jsonb, '{"operator": "filled", "values": []}'::jsonb),
				(12, null::jsonb, '{"operator": "empty", "values": []}'::jsonb),
				(13, '0'::jsonb, '{"operator": "empty", "values": []}'::jsonb)
		) as test (place, answer, condition)
		order by test.place
	$$,
	$$
		values (1, true), (2, false), (3, false), (4, true), (5, false), (6, true), (7, false), (8, false), (9, true),
			(10, true), (11, false), (12, true), (13, false)
	$$,
	'a condition holds for one of its values, a ticked one of several, an answer or none; is and is_not need an answer'
);
select is(
	(select array_agg(shown.question ->> 'key' order by shown.place)
	from private.find_shown_survey_pages(pg_temp.pages(), '{"q-single": 1, "q-yes": 0, "q-rating": 2}') with ordinality as shown (page_key, question, place)),
	array['q-single', 'q-yes', 'q-rating', 'f-better', 'q-multiple', 'q-list', 'q-open'],
	'after Ja every page shows, and a 2 opens its follow-up question'
);
select is(
	(select array_agg(shown.page_key || ' ' || (shown.question ->> 'key') order by shown.place)
	from private.find_shown_survey_pages(pg_temp.pages(), '{"q-single": 3, "q-yes": 1, "q-rating": 2}') with ordinality as shown (page_key, question, place)),
	array['p1 q-single', 'p1 f-why', 'p1 q-yes', 'p4 q-open'],
	'after Nee the rule skips to page 4, an answer on a page that did not show counts for nothing, and "Iets anders" opens its follow-up question'
);
select is(private.survey_length(1), 'Eén vraag, één minuut', 'the push says one question in words');
select is(private.survey_length(4), 'Vier vragen, twee minuten', 'and four');
select is(private.survey_length(12), 'Twaalf vragen, zes minuten', 'and twelve');
select is(private.survey_length(13), '13 vragen, zeven minuten', 'and in figures above twelve');


-- ---------------------------------------------------------------------------------------------------
-- What is wrong with a survey (24)
-- ---------------------------------------------------------------------------------------------------

select is(private.find_survey_problem(pg_temp.pages()), null::text, 'the test survey has nothing wrong');
select is(private.find_survey_problem('[]'), 'a survey needs a question', 'a survey needs a page');
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{2,questions}', '[]')),
	'page 3 has no question', 'every page needs a question'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,rule,conditions,0,questionKey}', '"q-list"')),
	'the rule of page 2 looks at a question that is not on an earlier page',
	'a rule cannot look at a question on its own page or a later one'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,rule,conditions,0,questionKey}', '"q-gone"')),
	'the rule of page 2 looks at a question that is not on an earlier page',
	'nor at a question that is no longer there'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,rule,conditions,0,values}', '[2]')),
	'the rule of page 2 looks for an answer its question does not have',
	'a rule looks for an answer its question can have'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,rule,otherwisePageKey}', '"p1"')),
	'the rule of page 2 leads to a page that is not after it',
	'a rule only skips ahead'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,0,followUps,0,showWhen}', '{"operator": "is", "values": [4]}')),
	'follow-up question f-why looks for an answer its question does not have',
	'a follow-up question looks for an answer the question above it can have'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{3,questions,0,followUps}', '[{"key": "f-open", "kind": "open", "title": "En?", "isRequired": false, "items": [], "showWhen": {"operator": "is", "values": [1]}}]')),
	'follow-up question f-open compares an open answer: only filled or empty can',
	'an open answer is only filled or empty'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,questions,0,scaleMax}', '7')),
	'question q-rating is not a score up to 5 or 10', 'a score goes up to 5 or 10'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{2,questions,0,key}', '"q-single"')),
	'the key q-single is used more than once', 'every key is used once'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,questions,1,maxChoices}', '4')),
	'question q-multiple lets you tick a number of choices it does not have', 'at most as many to tick as there are choices'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1}', '"Pagina twee"')),
	'page 2 is not a page', 'a page is an object'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,1,kind}', '"slider"')),
	'question q-yes has no kind', 'a question is one of the six kinds'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,1,isRequired}', '"ja"')),
	'question q-yes does not say whether it is required', 'a question says with true or false whether it is required'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,1,items}', '["Ja", "Nee", "Misschien"]')),
	'question q-yes has the wrong number of choices for its kind', 'yes or no has two choices'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{2,questions,0,items}', '["Utrecht"]')),
	'question q-list has the wrong number of choices for its kind', 'a list has at least two'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,0,items,1}', '5')),
	'a choice of question q-single is not a line of 1 to 100 characters', 'a choice is text'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,0,items,1}', to_jsonb(repeat('a', 101)))),
	'a choice of question q-single is not a line of 1 to 100 characters', 'of at most 100 characters'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,questions,0,hasOther}', 'true')),
	'question q-rating cannot have "Iets anders"', '"Iets anders" is only for a choice'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{3,questions,0,maxLength}', '0')),
	'question q-open allows no answer of 1 to 2000 characters', 'an open answer may be 1 to 2000 characters long'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{1,questions,0,lowLabel}', to_jsonb(repeat('a', 41)))),
	'question q-rating has a word at an end of its score that is not a text of at most 40 characters',
	'the words at the ends of a score are at most 40 characters'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{2,questions,0,hasSearch}', '"ja"')),
	'question q-list has a switch that is not true or false', 'a switch is true or false'
);
select is(
	private.find_survey_problem(jsonb_set(pg_temp.pages(), '{0,questions,0,followUps,0,followUps}', '[{"key": "f-deep", "kind": "open", "title": "Nog dieper?", "isRequired": false, "items": [], "showWhen": {"operator": "filled", "values": []}}]')),
	'follow-up question f-why has follow-up questions of its own', 'a follow-up question goes one level deep'
);


-- ---------------------------------------------------------------------------------------------------
-- Making a draft: Inhoud with edit access only (12)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select throws_ok(
	$$ insert into public.surveys (title) values ('Pgtap enquête') $$,
	'42501', null, 'a member makes no survey'
);

select pg_temp.sign_in('sv_yakuza');
select throws_ok(
	$$ insert into public.surveys (title) values ('Pgtap enquête') $$,
	'42501', null, 'a yakuza (Inhoud read) makes no survey'
);

select pg_temp.sign_in('sv_editor');
select lives_ok(
	$$ insert into public.surveys (title) values ('Pgtap enquête') $$,
	'an editor makes a survey'
);
select is((select status::text from public.surveys where id = pg_temp.survey_id()), 'draft', 'a new survey is a draft');
select is((select pages from public.surveys where id = pg_temp.survey_id()), '[]'::jsonb, 'without pages');
select throws_ok(
	format($$ update public.surveys set status = 'open' where id = %s $$, pg_temp.survey_id()),
	'42501', null, 'the status is not changed directly'
);
select throws_ok(
	format($$ update public.surveys set audience = 'everyone', audience_count = 1 where id = %s $$, pg_temp.survey_id()),
	'42501', null, 'nor who it went to'
);
select lives_ok(
	format($$ update public.surveys set pages = pg_temp.pages() where id = %s $$, pg_temp.survey_id()),
	'an editor writes the pages of a draft'
);
select throws_ok(
	format($$ update public.surveys set pages = '{}' where id = %s $$, pg_temp.survey_id()),
	'23514', null, 'the pages are a list'
);
select throws_ok(
	format($$ update public.surveys set pages = jsonb_build_array(repeat('a', 200000)) where id = %s $$, pg_temp.survey_id()),
	'23514', null, 'of less than 200 kB'
);

select pg_temp.sign_in('sv_yakuza');
select is(
	(select jsonb_array_length(pages) from public.surveys where id = pg_temp.survey_id()),
	4, 'a yakuza (Inhoud read) reads a draft and its pages'
);
update public.surveys set pages = '[]' where id = pg_temp.survey_id();
select is(
	(select jsonb_array_length(pages) from public.surveys where id = pg_temp.survey_id()),
	4, 'but does not change them'
);


-- ---------------------------------------------------------------------------------------------------
-- A draft stays with Inhoud (2)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select is((select count(*)::int from public.surveys where id = pg_temp.survey_id()), 0, 'a member does not see a draft');
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', '{}') $$, pg_temp.survey_id()),
	'P0002', null, 'a draft takes no answers'
);


-- ---------------------------------------------------------------------------------------------------
-- Sending (15)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id()),
	'42501', null, 'a member sends no survey'
);

select pg_temp.sign_in('sv_yakuza');
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id()),
	'42501', null, 'a yakuza (Inhoud read) sends no survey'
);

select pg_temp.sign_in('sv_editor');
insert into public.surveys (title, pages)
values ('Pgtap kapot', jsonb_set(pg_temp.pages(), '{1,rule,conditions,0,questionKey}', '"q-gone"'));
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id('Pgtap kapot')),
	'23514', 'send_survey: the rule of page 2 looks at a question that is not on an earlier page',
	'a survey whose rule looks at a question that is gone is not sent'
);
select is(
	public.survey_results(pg_temp.survey_id('Pgtap kapot')) - 'members',
	'{"responses": 0, "complete": 0, "modes": {"anonymous": 0, "discord_name": 0, "account": 0}, "audience_count": null, "people": [], "pages": [], "questions": []}'::jsonb,
	'a draft, whose pages are not checked yet, gives the numbers of no responses'
);
insert into public.surveys (title) values ('Pgtap leeg');
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id('Pgtap leeg')),
	'23514', 'send_survey: a survey needs a question', 'nor one without a question'
);
select lives_ok(
	format($$ select public.send_survey(%s, 'staff') $$, pg_temp.survey_id()),
	'an editor sends the survey to the staff'
);
select is((select status::text from public.surveys where id = pg_temp.survey_id()), 'open', 'a sent survey is open');
select is(
	(select audience::text || ' · ' || audience_count from public.surveys where id = pg_temp.survey_id()),
	'staff · ' || pg_temp.staff_count(), 'it keeps who it went to and how many got it'
);
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id()),
	'23514', null, 'a survey is sent once'
);

reset role;
select is(
	(select count(*)::int from public.notifications
	where href = '/enquete/?id=' || pg_temp.survey_id() and member_id in (pg_temp.member_id('sv_yakuza'), pg_temp.member_id('sv_editor'))),
	2, 'the staff gets a notification that leads to the fill-in page'
);
select is(
	(select count(*)::int from public.notifications
	where href = '/enquete/?id=' || pg_temp.survey_id() and member_id = pg_temp.member_id('sv_member')),
	0, 'a member outside the audience gets none'
);
select is(
	(select body from public.notifications
	where href = '/enquete/?id=' || pg_temp.survey_id() and member_id = pg_temp.member_id('sv_editor')),
	'Zes vragen, drie minuten. Tik om mee te doen.', 'the push says in words how long it takes, without the follow-up questions'
);
select is(
	(select details ->> 'title' from public.audit_log where action = 'survey_sent' and (details ->> 'survey_id')::bigint = pg_temp.survey_id()),
	'Pgtap enquête', 'sending is in the audit log with the title'
);

select pg_temp.sign_in('sv_editor');
update public.surveys set title = 'Veranderd', pages = '[]' where id = pg_temp.survey_id();
select is(
	(select title || ' · ' || jsonb_array_length(pages) from public.surveys where id = pg_temp.survey_id()),
	'Pgtap enquête · 4', 'a sent survey and its pages no longer change'
);
select is(public.count_staff(), pg_temp.staff_count(), 'count_staff counts stand-staff and up with an account');


-- ---------------------------------------------------------------------------------------------------
-- An answer of each kind, right and wrong (19)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select throws_ok(
	format($$ insert into public.survey_responses (survey_id, mode) values (%s, 'anonymous') $$, pg_temp.survey_id()),
	'42501', null, 'nobody writes a response directly'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-gone": 1}')) $$, pg_temp.survey_id()),
	'23514', null, 'an answer is to a question of the survey'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-single": 4}')) $$, pg_temp.survey_id()),
	'23514', null, 'one choice: one of the choices or "Iets anders", not past it'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-yes": 2}')) $$, pg_temp.survey_id()),
	'23514', null, 'yes or no: one of the two'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-rating": 11}')) $$, pg_temp.survey_id()),
	'23514', null, 'a score: not above its highest'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-rating": 2.5}')) $$, pg_temp.survey_id()),
	'23514', null, 'a score: a whole number'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-multiple": [0, 7]}')) $$, pg_temp.survey_id()),
	'23514', null, 'several choices: each one of the choices'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-multiple": [0, 1, 2]}')) $$, pg_temp.survey_id()),
	'23514', null, 'several choices: no more than may be ticked'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-multiple": 1}')) $$, pg_temp.survey_id()),
	'23514', null, 'several choices: a list'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-list": 3}')) $$, pg_temp.survey_id()),
	'23514', null, 'a list: one of its choices, and without "Iets anders" nothing past them'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers('Eenentwintig tekens!!')) $$, pg_temp.survey_id()),
	'23514', null, 'an open answer: not longer than its question allows'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-open": 5}')) $$, pg_temp.survey_id()),
	'23514', null, 'an open answer: text'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers() - 'q-rating') $$, pg_temp.survey_id()),
	'23514', 'submit_survey_response: question q-rating needs an answer', 'a required question that showed needs an answer'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers(change => '{"q-rating": 2}')) $$, pg_temp.survey_id()),
	'23514', 'submit_survey_response: question f-better needs an answer', 'so does a required follow-up question that showed'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.no_answers('Nee') || '{"q-single": 3}') $$, pg_temp.survey_id()),
	'23514', 'submit_survey_response: question f-why needs an answer', 'and the one under "Iets anders"'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.yes_answers('  Een middag tekenen ')) $$, pg_temp.survey_id()),
	'a member answers anonymously, with a right answer of every kind'
);
select is(
	pg_temp.stored_answers('anonymous'),
	'{"q-single": 1, "q-yes": 0, "q-rating": 8, "q-multiple": [0, 2], "q-list": 2, "q-open": "Een middag tekenen"}'::jsonb,
	'the answers are kept: each choice once in order, the text without the spaces around it'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.yes_answers()) $$, pg_temp.survey_id()),
	'23505', null, 'a member answers once, also in another mode'
);
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id()), 1, 'a member reads their own participation');


-- ---------------------------------------------------------------------------------------------------
-- What did not show (4)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member_two');
select lives_ok(
	format(
		$$ select public.submit_survey_response(%s, 'discord_name', '{"q-single": 3, "f-why": "Een quiz", "q-yes": 1, "q-rating": 9, "f-better": "Niets", "q-multiple": [], "q-list": 1, "q-open": " Ramen eten "}', '  noor.draws ') $$,
		pg_temp.survey_id()
	),
	'after Nee, the required questions of the page that did not show need no answer'
);
select is(
	pg_temp.stored_answers('discord_name'),
	'{"q-single": 3, "f-why": "Een quiz", "q-yes": 1, "q-open": "Ramen eten"}'::jsonb,
	'and their answers are not kept'
);

reset role;
select is(
	(select count(*)::int from public.survey_responses
	where survey_id = pg_temp.survey_id() and mode = 'anonymous' and member_id is null and discord_handle is null),
	1, 'the anonymous response holds no member and no name'
);
select is(
	(select discord_handle from public.survey_responses where survey_id = pg_temp.survey_id() and mode = 'discord_name'),
	'noor.draws', 'the typed Discord name is kept, without the spaces around it'
);


-- ---------------------------------------------------------------------------------------------------
-- Changing your answers after signing in (6)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member_three');
select lives_ok(
	format(
		$$ select public.submit_survey_response(%s, 'account', '{"q-single": 0, "q-yes": 0, "q-rating": 2, "f-better": "Meer pauzes", "q-multiple": [1], "q-open": "Een gamenight"}') $$,
		pg_temp.survey_id()
	),
	'a member answers signed in'
);
select is((select count(*)::int from public.survey_responses where survey_id = pg_temp.survey_id()), 1, 'a member reads their own linked response');
select lives_ok(
	format(
		$$ select public.submit_survey_response(%s, 'account', '{"q-single": 0, "q-yes": 0, "q-rating": 2, "f-better": "Kortere rijen", "q-multiple": [1]}') $$,
		pg_temp.survey_id()
	),
	'signed in, answering again changes the answers'
);
select is(
	(select answers from public.survey_responses where survey_id = pg_temp.survey_id()),
	'{"q-single": 0, "q-yes": 0, "q-rating": 2, "f-better": "Kortere rijen", "q-multiple": [1]}'::jsonb,
	'the changed answers replaced the old ones, also the one left out'
);
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id() and member_id <> pg_temp.member_id('sv_member_three')), 0, 'a member never reads who else took part');

select pg_temp.sign_in('sv_editor');
select is((select response_count from public.surveys where id = pg_temp.survey_id()), 3, 'three members answered; the change counted once');


-- ---------------------------------------------------------------------------------------------------
-- The results (12)
-- ---------------------------------------------------------------------------------------------------

select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id()), 0, 'the redactie never reads who took part');
select is((select count(*)::int from public.survey_responses where survey_id = pg_temp.survey_id()), 3, 'an editor reads the responses');
select is(
	public.survey_results(pg_temp.survey_id()) - 'people' - 'questions' - 'members' - 'pages',
	jsonb_build_object(
		'responses', 3,
		'complete', 2,
		'modes', jsonb_build_object('anonymous', 1, 'discord_name', 1, 'account', 1),
		'audience_count', pg_temp.staff_count()
	),
	'survey_results counts the responses, the complete ones (every question that showed answered) and each way of filling in'
);
select is(
	public.survey_results(pg_temp.survey_id()) -> 'pages',
	'[{"key": "p1", "people": 3}, {"key": "p2", "people": 2}, {"key": "p3", "people": 2}, {"key": "p4", "people": 3}]'::jsonb,
	'and how many people each page showed to'
);
select is(
	public.survey_results(pg_temp.survey_id()) -> 'questions',
	'[
		{"key": "q-single", "answered": 3, "counts": [1, 1, 0, 1]},
		{"key": "f-why", "answered": 1, "counts": []},
		{"key": "q-yes", "answered": 3, "counts": [2, 1]},
		{"key": "q-rating", "answered": 2, "counts": [0, 1, 0, 0, 0, 0, 0, 1, 0, 0]},
		{"key": "f-better", "answered": 1, "counts": []},
		{"key": "q-multiple", "answered": 2, "counts": [1, 1, 1]},
		{"key": "q-list", "answered": 1, "counts": [0, 0, 1]},
		{"key": "q-open", "answered": 2, "counts": []}
	]'::jsonb,
	'and per question and follow-up question how many answered and picked each answer, "Iets anders" last'
);
select is(
	(select jsonb_agg(person - 'response') from jsonb_array_elements(public.survey_results(pg_temp.survey_id()) -> 'people') as person),
	'[{"mode": "account", "name": "Name Surname 6"}, {"mode": "discord_name", "name": "noor.draws"}]'::jsonb,
	'and names who answered with a name, also members the redactie cannot read itself'
);
select is(
	(public.survey_results(pg_temp.survey_id(), '[{"questionKey": "q-yes", "operator": "is", "values": [0]}]') -> 'modes'),
	'{"anonymous": 1, "discord_name": 0, "account": 1}'::jsonb,
	'a filter counts only who gave that answer'
);
select is(
	(public.survey_results(pg_temp.survey_id(), '[{"questionKey": "q-yes", "operator": "is", "values": [0]}, {"questionKey": "q-open", "operator": "filled", "values": []}]') ->> 'responses'),
	'1', 'and every filter must hold'
);
select is(
	(select jsonb_agg(answer.value order by answer.value ->> 'text') from jsonb_array_elements(public.survey_open_answers(pg_temp.survey_id(), 'q-open') -> 'answers') as answer (value)),
	'[{"text": "Een middag tekenen", "opened_by": null, "mode": "anonymous", "name": null}, {"text": "Ramen eten", "opened_by": null, "mode": "discord_name", "name": "noor.draws"}]'::jsonb,
	'survey_open_answers gives the open answers with how they were filled in, and the name to edit access'
);
select is(
	public.survey_open_answers(pg_temp.survey_id(), 'q-open', search => 'RAMEN') ->> 'total',
	'1', 'it searches, in any case'
);
select is(
	public.survey_open_answers(pg_temp.survey_id(), 'f-better', opened_by => 2) -> 'answers' -> 0 -> 'opened_by',
	'2'::jsonb, 'it gives a follow-up question''s answers after one answer to the question above it, with that answer'
);
select is(
	public.survey_open_answers(pg_temp.survey_id(), 'q-open', '[{"questionKey": "q-yes", "operator": "is", "values": [1]}]') ->> 'total',
	'1', 'and takes filters'
);


-- ---------------------------------------------------------------------------------------------------
-- Inhoud with read access: the numbers and the open answers, without names (6)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_yakuza');
select is((select count(*)::int from public.survey_responses where survey_id = pg_temp.survey_id()), 0, 'a yakuza (Inhoud read) reads no responses');
select is(
	(public.survey_results(pg_temp.survey_id()) -> 'questions' -> 0 -> 'counts'),
	'[1, 1, 0, 1]'::jsonb, 'but reads the numbers'
);
select is(
	(public.survey_results(pg_temp.survey_id()) -> 'people'),
	'[]'::jsonb, 'without the names of who answered with one'
);
select is(
	(select count(answer.value ->> 'name')::int || ' · ' || count(*) from jsonb_array_elements(public.survey_open_answers(pg_temp.survey_id(), 'q-open') -> 'answers') as answer (value)),
	'0 · 2', 'and the open answers without names'
);

select pg_temp.sign_in('sv_event_manager');
select throws_ok(
	format($$ select public.survey_results(%s) $$, pg_temp.survey_id()),
	'42501', null, 'an event manager without Inhoud reads no numbers'
);
select throws_ok(
	format($$ select public.survey_open_answers(%s, 'q-open') $$, pg_temp.survey_id()),
	'42501', null, 'and no open answers'
);


-- ---------------------------------------------------------------------------------------------------
-- Filling in without an account (16)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.visit_from('203.0.113.7');
select is((select count(*)::int from public.surveys where title = 'Pgtap enquête'), 1, 'a visitor reads a sent survey');
select is((select count(*)::int from public.surveys where title = 'Pgtap kapot'), 0, 'but never a draft');
select is(
	(select pages from public.surveys where title = 'Pgtap enquête'),
	pg_temp.pages(), 'a visitor reads a sent survey''s pages'
);
select throws_ok(
	$$ select response_count from public.surveys $$,
	'42501', null, 'a visitor does not read how many answered'
);
select throws_ok(
	$$ select audience_count from public.surveys $$,
	'42501', null, 'nor how many got it'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.no_answers('Boekenruil')) $$, pg_temp.survey_id()),
	'a visitor answers anonymously'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'discord_name', pg_temp.no_answers('Karaoke'), 'kiwi.cos') $$, pg_temp.survey_id()),
	'a visitor answers with a Discord name'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'discord_name', pg_temp.no_answers('Zonder naam'), '   ') $$, pg_temp.survey_id()),
	'23514', null, 'the Discord name way needs a name'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.no_answers('Zonder account')) $$, pg_temp.survey_id()),
	'42501', null, 'a visitor cannot answer with an account'
);
select throws_ok(
	$$ select count(*) from public.survey_responses $$,
	'42501', null, 'a visitor reads no responses'
);
select throws_ok(
	format($$ select public.survey_results(%s) $$, pg_temp.survey_id()),
	'42501', null, 'nor the numbers'
);
select throws_ok(
	$$ select public.count_staff() $$,
	'42501', null, 'a visitor counts no staff'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.no_answers('Nog een')) from generate_series(1, 18) $$, pg_temp.survey_id()),
	'one internet address gives 20 answers in an hour'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.no_answers('De 21e')) $$, pg_temp.survey_id()),
	'PT429', null, 'the 21st from that address is refused'
);

select pg_temp.visit_from('198.51.100.4');
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.no_answers('Ander adres')) $$, pg_temp.survey_id()),
	'another address still answers'
);

reset role;
select is(
	(select response_count from public.surveys where id = pg_temp.survey_id()),
	24, 'the 21 answers of visitors count, the refused one does not'
);


-- ---------------------------------------------------------------------------------------------------
-- Removing your answers, and closing (4)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member_three');
select lives_ok(
	format($$ select public.delete_my_survey_response(%s) $$, pg_temp.survey_id()),
	'a member removes their linked answers'
);
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id()), 0, 'and may answer again');

select pg_temp.sign_in('sv_editor');
select lives_ok(
	format($$ select public.close_survey(%s) $$, pg_temp.survey_id()),
	'an editor closes the survey'
);

select pg_temp.sign_in('sv_member_three');
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.yes_answers()) $$, pg_temp.survey_id()),
	'23514', null, 'a closed survey refuses answers'
);

select * from finish();

rollback;
