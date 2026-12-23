-- A survey's questions move onto pages, and a filled-in survey's answers into one document. surveys.pages holds the
-- pages a member goes through one by one: each with its questions, the follow-up questions under an answer, and a rule
-- that decides whether the page shows. survey_responses.answers holds the answers by question key. One document per
-- survey and one per response, so the editor saves, undoes and copies a survey as a whole, and one shape of condition
-- serves a follow-up question, a page's rule and a filter on the results. The tables survey_questions and
-- survey_answers go, with the question kinds' type and the check on their choices.
--
-- Every survey made so far goes, with its responses, who took part and the notifications that lead to it: nothing is
-- converted.
--
-- The shape of surveys.pages (the editor's types are in src/lib/surveys/surveyPages.ts):
--   page       { key, title, rule?: { conditions: condition[], otherwisePageKey? }, questions: question[] }
--   question   { key, kind, title, isRequired, items: text[], hasOther?, isShuffled?, maxChoices?, scaleMax?: 5 | 10,
--                lowLabel?, highLabel?, hasSearch?, isLong?, maxLength?, followUps: follow-up[] }
--   follow-up  a question without followUps, with showWhen: { operator, values }
--   condition  { questionKey, operator: 'is' | 'is_not' | 'filled' | 'empty', values: number[] }
-- kind is single, multiple, yes_no, rating, list or open. Keys are text and unique within a survey; a copy keeps them.
--
-- The shape of survey_responses.answers: { <question key>: answer }. An answer is a number for one choice, yes or no
-- and a list (the place of the choice in items, from 0, with "Iets anders" at the place items.length) and for a score
-- (1 to scaleMax); a list of those places for several choices; text for an open question. Nothing else: no day, no
-- time it took.
--
-- How a member goes through the pages: from the first to the last. A page with a rule shows when every one of its
-- conditions holds; otherwise the member goes on to the page otherwisePageKey names, or to the next page. A condition
-- looks at a question on an earlier page; a follow-up question shows when its showWhen holds for the answer to the
-- question it hangs under, one level deep. What did not show is not required, and its answers are not kept.
--
-- 1. The old surveys go
-- 2. The columns, and the tables that go
-- 3. Helpers: every question, the answers a question can have, a condition and a list of them, the pages a member saw,
--    what is wrong with a question and with a survey
-- 4. Filling in: submit_survey_response()
-- 5. Reading the answers: survey_results() and survey_open_answers()
-- 6. Sending: send_survey() and private.survey_length()
-- 7. The survey after a con: create_con_survey()
-- 8. Who may call what


-- ---------------------------------------------------------------------------------------------------
-- 1. The old surveys go
-- ---------------------------------------------------------------------------------------------------

-- Only send_survey() makes notifications of this kind, and each leads to a survey.
delete from public.notifications where kind = 'surveys';

-- Their questions, answers, responses, who took part and the counts per internet address go with them (on delete
-- cascade). The audit log keeps "Verstuurde enquête <titel>": the title is copied there.
delete from public.surveys;


-- ---------------------------------------------------------------------------------------------------
-- 2. The columns, and the tables that go
-- ---------------------------------------------------------------------------------------------------

alter table public.surveys
	-- The pages with their questions (the shape at the top of this file). An editor writes it while the survey is a
	-- draft; send_survey() checks it (private.find_survey_problem) before anyone can answer it.
	add column pages jsonb not null default '[]'
		check (jsonb_typeof(pages) = 'array' and octet_length(pages::text) < 200000),
	-- Who got the push and how many members that were, as send_survey() left them; null while it is a draft.
	add column audience public.survey_audience,
	add column audience_count integer check (audience_count >= 0);

-- The answers by question key (the shape at the top of this file), as submit_survey_response() kept them.
alter table public.survey_responses
	add column answers jsonb not null default '{}' check (jsonb_typeof(answers) = 'object');

drop table public.survey_answers;
drop table public.survey_questions;
drop type public.survey_question_kind;
drop function private.are_survey_items_valid(text[]);


-- ---------------------------------------------------------------------------------------------------
-- 3. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Every question of a survey's pages and every follow-up question, in order: each question, then its follow-up
-- questions. Each row has the key and the place (from 1) of its page, the question's place on that page, and for a
-- follow-up question its place under the question (0 for the question itself) and that question (parent; null for the
-- question itself). Filling in, the results, the open answers, sending and the checks before sending all read the
-- questions through this, so they read them the same way.
create function private.list_survey_questions(pages jsonb)
returns table (page_key text, page_place bigint, question_place bigint, follow_up_place bigint, question jsonb, parent jsonb)
language sql
immutable
set search_path = ''
as $$
	select listed.page_key, listed.page_place, listed.question_place, listed.follow_up_place, listed.question, listed.parent
	from (
		select page.value ->> 'key' as page_key,
			page.place as page_place,
			asked.place as question_place,
			0::bigint as follow_up_place,
			asked.value as question,
			null::jsonb as parent
		from jsonb_array_elements(pages) with ordinality as page (value, place)
		cross join jsonb_array_elements(page.value -> 'questions') with ordinality as asked (value, place)
		union all
		select page.value ->> 'key', page.place, asked.place, follow_up.place, follow_up.value, asked.value
		from jsonb_array_elements(pages) with ordinality as page (value, place)
		cross join jsonb_array_elements(page.value -> 'questions') with ordinality as asked (value, place)
		cross join jsonb_array_elements(asked.value -> 'followUps') with ordinality as follow_up (value, place)
	) as listed
	order by listed.page_place, listed.question_place, listed.follow_up_place;
$$;

-- The numbers an answer to a question can be: for one choice, several choices, yes or no and a list the places of its
-- items from 0, with "Iets anders" one place after the last; for a score 1 to scaleMax; none for an open question.
-- Checking an answer, counting the results and checking a condition all ask this, so they agree.
create function private.list_survey_answer_places(question jsonb)
returns setof integer
language sql
immutable
set search_path = ''
as $$
	select place
	from generate_series(1, case when question ->> 'kind' = 'rating' then (question ->> 'scaleMax')::numeric::integer else 0 end) as place
	union all
	select place
	from generate_series(0, case
		when question ->> 'kind' in ('single', 'multiple', 'yes_no', 'list')
			then jsonb_array_length(question -> 'items') + case when (question ->> 'hasOther')::boolean then 1 else 0 end - 1
		else -1
	end) as place;
$$;

-- Whether a condition holds for an answer: a condition of a page's rule or a filter (whose questionKey says which
-- answer to pass), or a follow-up question's showWhen (the answer to the question it hangs under). answer is the
-- answer as stored, or null when the question has none.
--   filled   the question was answered;
--   empty    it was not (also when it did not show);
--   is       it was answered, with one of the values (several choices: one of them is ticked);
--   is_not   it was answered, with none of the values.
-- jsonb's @> finds a number in a list of numbers and in itself, so one test serves one answer and several.
create function private.is_survey_condition_met(answer jsonb, condition jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select case condition ->> 'operator'
		when 'filled' then answer is not null
		when 'empty' then answer is null
		when 'is' then answer is not null and exists (
			select 1 from jsonb_path_query(condition, '$.values[*]') as wanted where answer @> wanted
		)
		when 'is_not' then answer is not null and not exists (
			select 1 from jsonb_path_query(condition, '$.values[*]') as wanted where answer @> wanted
		)
		else false
	end;
$$;

-- Whether every condition of a list holds for these answers, each for the answer to its questionKey: a page's rule, or
-- the filters on the results. No conditions (none, or null) all hold.
create function private.are_survey_conditions_met(answers jsonb, conditions jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(private.is_survey_condition_met(answers -> (condition.value ->> 'questionKey'), condition.value)), true)
	from jsonb_array_elements(coalesce(conditions, '[]')) as condition (value);
$$;

-- What a member with these answers was shown, in order: one row per question that showed, with the key of its page; a
-- follow-up question that showed is a row of its own, right after the question it hangs under. A rule reads only the
-- answers to questions shown before it, so an answer to something that did not show never counts. A rule whose
-- otherwisePageKey is not a later page goes on to the next page (find_survey_problem() refuses to send one).
create function private.find_shown_survey_pages(pages jsonb, answers jsonb)
returns table (page_key text, question jsonb)
language plpgsql
immutable
set search_path = ''
as $$
declare
	page_place integer := 0;
	next_place integer;
	page jsonb;
	asked jsonb;
	follow_up jsonb;
	-- The answers to the questions shown so far.
	shown_answers jsonb := '{}';
begin
	while page_place < jsonb_array_length(pages) loop
		page := pages -> page_place;

		if not private.are_survey_conditions_met(shown_answers, page -> 'rule' -> 'conditions') then
			select other.place - 1 into next_place
			from jsonb_array_elements(pages) with ordinality as other (value, place)
			where other.value ->> 'key' = page -> 'rule' ->> 'otherwisePageKey';

			page_place := case when next_place > page_place then next_place else page_place + 1 end;
			continue;
		end if;

		for asked in select value from jsonb_array_elements(page -> 'questions') loop
			page_key := page ->> 'key';
			question := asked;
			return next;

			if answers ? (asked ->> 'key') then
				shown_answers := shown_answers || jsonb_build_object(asked ->> 'key', answers -> (asked ->> 'key'));
			end if;

			for follow_up in select value from jsonb_array_elements(coalesce(asked -> 'followUps', '[]')) loop
				if private.is_survey_condition_met(shown_answers -> (asked ->> 'key'), follow_up -> 'showWhen') then
					question := follow_up;
					return next;

					if answers ? (follow_up ->> 'key') then
						shown_answers := shown_answers || jsonb_build_object(follow_up ->> 'key', answers -> (follow_up ->> 'key'));
					end if;
				end if;
			end loop;
		end loop;

		page_place := page_place + 1;
	end loop;
end;
$$;

-- What is wrong with one question or follow-up question, in words, or null when nothing is: a key, one of the six
-- kinds, a title, whether it is required, and choices that fit its kind (two to thirty for one or several choices, two
-- for yes or no, two to two hundred for a list, none for a score or an open question); "Iets anders" only on a choice;
-- at most as many to tick as there are choices; a score up to 5 or 10; an open answer of at most 1 to 2000 characters;
-- the words at the ends of a score of at most 40 characters; the switches (shuffled, search, long) true or false; and
-- a follow-up question without follow-up questions of its own.
create function private.find_survey_question_problem(question jsonb, is_follow_up boolean)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
	question_key text := question ->> 'key';
	question_kind text := question ->> 'kind';
	choice_count integer;
begin
	if jsonb_typeof(question -> 'key') is distinct from 'string' or char_length(question_key) not between 1 and 100 then
		return 'a question has no key of 1 to 100 characters';
	end if;

	if question_kind is null or question_kind not in ('single', 'multiple', 'yes_no', 'rating', 'list', 'open') then
		return format('question %s has no kind', question_key);
	end if;

	if jsonb_typeof(question -> 'title') is distinct from 'string' or char_length(btrim(question ->> 'title')) not between 1 and 200 then
		return format('question %s has no title of 1 to 200 characters', question_key);
	end if;

	if jsonb_typeof(question -> 'isRequired') is distinct from 'boolean' then
		return format('question %s does not say whether it is required', question_key);
	end if;

	if jsonb_typeof(question -> 'items') is distinct from 'array' then
		return format('question %s has no list of choices', question_key);
	end if;

	if exists (
		select 1
		from jsonb_array_elements(question -> 'items') as item (value)
		where jsonb_typeof(item.value) <> 'string' or char_length(btrim(item.value #>> '{}')) not between 1 and 100
	) then
		return format('a choice of question %s is not a line of 1 to 100 characters', question_key);
	end if;

	choice_count := jsonb_array_length(question -> 'items');

	if (question_kind in ('single', 'multiple') and choice_count not between 2 and 30)
		or (question_kind = 'yes_no' and choice_count <> 2)
		or (question_kind = 'list' and choice_count not between 2 and 200)
		or (question_kind in ('rating', 'open') and choice_count <> 0) then
		return format('question %s has the wrong number of choices for its kind', question_key);
	end if;

	if jsonb_typeof(question -> 'hasOther') not in ('boolean', 'null')
		or jsonb_typeof(question -> 'isShuffled') not in ('boolean', 'null')
		or jsonb_typeof(question -> 'hasSearch') not in ('boolean', 'null')
		or jsonb_typeof(question -> 'isLong') not in ('boolean', 'null') then
		return format('question %s has a switch that is not true or false', question_key);
	end if;

	if (question ->> 'hasOther')::boolean and question_kind not in ('single', 'multiple', 'list') then
		return format('question %s cannot have "Iets anders"', question_key);
	end if;

	if question_kind = 'multiple' and question ? 'maxChoices' and (
		jsonb_typeof(question -> 'maxChoices') <> 'number'
		or not exists (
			select 1
			from private.list_survey_answer_places(question) as place
			where to_jsonb(place + 1) = question -> 'maxChoices'
		)
	) then
		return format('question %s lets you tick a number of choices it does not have', question_key);
	end if;

	if question_kind = 'rating' and question -> 'scaleMax' is distinct from '5'::jsonb
		and question -> 'scaleMax' is distinct from '10'::jsonb then
		return format('question %s is not a score up to 5 or 10', question_key);
	end if;

	if jsonb_typeof(question -> 'lowLabel') not in ('string', 'null') or char_length(question ->> 'lowLabel') > 40
		or jsonb_typeof(question -> 'highLabel') not in ('string', 'null') or char_length(question ->> 'highLabel') > 40 then
		return format('question %s has a word at an end of its score that is not a text of at most 40 characters', question_key);
	end if;

	if question_kind = 'open' and question ? 'maxLength' and (
		jsonb_typeof(question -> 'maxLength') <> 'number'
		or not exists (
			select 1 from generate_series(1, 2000) as length where to_jsonb(length) = question -> 'maxLength'
		)
	) then
		return format('question %s allows no answer of 1 to 2000 characters', question_key);
	end if;

	if is_follow_up and coalesce(question -> 'followUps', '[]') <> '[]'::jsonb then
		return format('follow-up question %s has follow-up questions of its own', question_key);
	end if;

	return null;
end;
$$;

-- What is wrong with a survey's pages, in words for the error send_survey() raises, or null when nothing is. Before a
-- survey is sent nobody answers it, so a draft may be half done; once sent it no longer changes, so what is checked here
-- holds for every answer. It checks what filling in and the results rely on:
--   - at least one page, each with a key, a title (may be empty), at least one question and a rule that is a rule;
--   - every question and follow-up question (private.find_survey_question_problem);
--   - every key once in the survey (pages, questions and follow-up questions together);
--   - every condition (a follow-up question's showWhen, a rule's conditions) about a question it can see (the question
--     above it, or one on an earlier page), with one of the four operators, and for is and is_not at least one answer
--     that question can have; an open question only with filled or empty;
--   - a rule's otherwisePageKey naming a later page.
create function private.find_survey_problem(pages jsonb)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
	each_page record;
	each_question record;
	each_condition record;
	problem text;
	repeated_key text;
	condition_operator text;
begin
	if jsonb_typeof(pages) is distinct from 'array' or jsonb_array_length(pages) = 0 then
		return 'a survey needs a question';
	end if;

	-- The pages first: what list_survey_questions() reads must be lists.
	for each_page in select page.value, page.place from jsonb_array_elements(pages) with ordinality as page (value, place) loop
		if jsonb_typeof(each_page.value) <> 'object' then
			return format('page %s is not a page', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'key') is distinct from 'string' or char_length(each_page.value ->> 'key') not between 1 and 100 then
			return format('page %s has no key', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'title') is distinct from 'string' or char_length(each_page.value ->> 'title') > 120 then
			return format('page %s has no title of at most 120 characters', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'questions') is distinct from 'array' then
			return format('page %s has no question', each_page.place);
		end if;

		if jsonb_array_length(each_page.value -> 'questions') = 0 then
			return format('page %s has no question', each_page.place);
		end if;

		if exists (
			select 1
			from jsonb_array_elements(each_page.value -> 'questions') as asked (value)
			where jsonb_typeof(asked.value -> 'followUps') is distinct from 'array'
		) then
			return format('a question on page %s is not a question with a list of follow-up questions', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'rule') not in ('object', 'null') then
			return format('the rule of page %s is not a rule', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'rule') = 'object' and jsonb_typeof(each_page.value -> 'rule' -> 'conditions') is distinct from 'array' then
			return format('the rule of page %s has no list of conditions', each_page.place);
		end if;

		if each_page.value -> 'rule' ->> 'otherwisePageKey' is not null and not exists (
			select 1
			from jsonb_array_elements(pages) with ordinality as later (value, place)
			where later.place > each_page.place and later.value ->> 'key' = each_page.value -> 'rule' ->> 'otherwisePageKey'
		) then
			return format('the rule of page %s leads to a page that is not after it', each_page.place);
		end if;
	end loop;

	for each_question in select listed.question, listed.parent from private.list_survey_questions(pages) as listed loop
		problem := private.find_survey_question_problem(each_question.question, each_question.parent is not null);

		if problem is not null then
			return problem;
		end if;
	end loop;

	select every_key.key
	into repeated_key
	from (
		select page.value ->> 'key' as key from jsonb_array_elements(pages) as page (value)
		union all
		select listed.question ->> 'key' from private.list_survey_questions(pages) as listed
	) as every_key
	group by every_key.key
	having count(*) > 1
	limit 1;

	if repeated_key is not null then
		return format('the key %s is used more than once', repeated_key);
	end if;

	-- Every condition with the question it looks at: a follow-up question's showWhen with the question it hangs under,
	-- a rule's condition with the question of that key on an earlier page (null when there is none).
	for each_condition in
		select listed.question -> 'showWhen' as tested,
			listed.parent as target,
			format('follow-up question %s', listed.question ->> 'key') as owner
		from private.list_survey_questions(pages) as listed
		where listed.parent is not null
		union all
		select rule_condition.value,
			(
				select earlier.question
				from private.list_survey_questions(pages) as earlier
				where earlier.page_place < page.place and earlier.question ->> 'key' = rule_condition.value ->> 'questionKey'
			),
			format('the rule of page %s', page.place)
		from jsonb_array_elements(pages) with ordinality as page (value, place)
		cross join jsonb_array_elements(coalesce(page.value -> 'rule' -> 'conditions', '[]')) as rule_condition (value)
	loop
		if each_condition.target is null then
			return format('%s looks at a question that is not on an earlier page', each_condition.owner);
		end if;

		condition_operator := each_condition.tested ->> 'operator';

		if jsonb_typeof(each_condition.tested) is distinct from 'object' or condition_operator is null
			or condition_operator not in ('is', 'is_not', 'filled', 'empty') then
			return format('%s has no condition', each_condition.owner);
		end if;

		if condition_operator in ('is', 'is_not') and each_condition.target ->> 'kind' = 'open' then
			return format('%s compares an open answer: only filled or empty can', each_condition.owner);
		end if;

		if condition_operator in ('is', 'is_not') and jsonb_typeof(each_condition.tested -> 'values') is distinct from 'array' then
			return format('%s looks for no answer', each_condition.owner);
		end if;

		if condition_operator in ('is', 'is_not') and (
			jsonb_array_length(each_condition.tested -> 'values') = 0
			or exists (
				select 1
				from jsonb_array_elements(each_condition.tested -> 'values') as wanted (value)
				where not exists (
					select 1 from private.list_survey_answer_places(each_condition.target) as place where to_jsonb(place) = wanted.value
				)
			)
		) then
			return format('%s looks for an answer its question does not have', each_condition.owner);
		end if;
	end loop;

	return null;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Filling in
-- ---------------------------------------------------------------------------------------------------

-- RPC: stores a filled-in survey, from a signed-in member or a visitor without an account, once, when they press
-- "Versturen". answers is an object from question key to answer (the shape at the top of this file); a skipped
-- question is left out, or null, an empty list or text of only spaces. discord_name is the name typed for the
-- discord_name way. The survey must be open and allow the way. Every answer to a question that showed must fit its
-- kind; a required question that showed must be answered; the answers to what did not show are not kept. A signed-in
-- member answers once: a second time is refused, except in account mode, where the same call changes the member's
-- earlier answers. Without an account, account mode is refused and the limit per internet address applies.
create or replace function public.submit_survey_response(
	target_survey bigint,
	fill_mode public.survey_fill_mode,
	answers jsonb,
	discord_name text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	-- Null for a visitor without an account.
	answering_member bigint := private.current_member_id();
	clean_name text := nullif(btrim(submit_survey_response.discord_name), '');
	survey public.surveys;
	-- The answers that were given: without the skipped ones, and text without the spaces around it.
	given jsonb;
	-- What is kept: the answers to the questions that showed.
	kept jsonb := '{}';
	shown record;
	shown_key text;
	answer jsonb;
	saved_response uuid;
begin
	select * into survey from public.surveys where id = target_survey and status <> 'draft';

	if survey.id is null then
		raise exception 'submit_survey_response: no such survey' using errcode = 'no_data_found';
	end if;

	if not private.is_survey_open(survey) then
		raise exception 'submit_survey_response: the survey is closed' using errcode = 'check_violation';
	end if;

	if not fill_mode = any (survey.fill_modes) then
		raise exception 'submit_survey_response: this survey cannot be filled in that way' using errcode = 'check_violation';
	end if;

	if fill_mode = 'account' and answering_member is null then
		raise exception 'submit_survey_response: sign in to answer with your account' using errcode = 'insufficient_privilege';
	end if;

	if fill_mode = 'discord_name' and (clean_name is null or char_length(clean_name) > 100) then
		raise exception 'submit_survey_response: a Discord name is 1 to 100 characters' using errcode = 'check_violation';
	end if;

	if jsonb_typeof(answers) is distinct from 'object' or exists (
		select 1
		from jsonb_object_keys(answers) as answered (key)
		where answered.key not in (
			select listed.question ->> 'key' from private.list_survey_questions(survey.pages) as listed
		)
	) then
		raise exception 'submit_survey_response: answers must be an object of this survey''s questions'
			using errcode = 'check_violation';
	end if;

	select coalesce(jsonb_object_agg(
		given_answer.key,
		case when jsonb_typeof(given_answer.value) = 'string' then to_jsonb(btrim(given_answer.value #>> '{}')) else given_answer.value end
	), '{}')
	into given
	from jsonb_each(answers) as given_answer (key, value)
	where given_answer.value not in ('null'::jsonb, '[]'::jsonb)
		and not (jsonb_typeof(given_answer.value) = 'string' and btrim(given_answer.value #>> '{}') = '');

	for shown in select * from private.find_shown_survey_pages(survey.pages, given) loop
		shown_key := shown.question ->> 'key';
		answer := given -> shown_key;

		if answer is null then
			if (shown.question ->> 'isRequired')::boolean then
				raise exception 'submit_survey_response: question % needs an answer', shown_key using errcode = 'check_violation';
			end if;

			continue;
		end if;

		if shown.question ->> 'kind' = 'open' then
			if jsonb_typeof(answer) <> 'string'
				or char_length(answer #>> '{}') > coalesce((shown.question ->> 'maxLength')::numeric, 2000) then
				raise exception 'submit_survey_response: question % takes a text of at most % characters',
					shown_key, coalesce((shown.question ->> 'maxLength')::numeric, 2000) using errcode = 'check_violation';
			end if;
		elsif shown.question ->> 'kind' = 'multiple' then
			if jsonb_typeof(answer) <> 'array' then
				raise exception 'submit_survey_response: question % takes a list of choices', shown_key using errcode = 'check_violation';
			end if;

			if exists (
				select 1
				from jsonb_array_elements(answer) as picked (value)
				where not exists (
					select 1 from private.list_survey_answer_places(shown.question) as place where to_jsonb(place) = picked.value
				)
			) then
				raise exception 'submit_survey_response: not a choice of question %', shown_key using errcode = 'check_violation';
			end if;

			-- Each choice once, in the order of the choices.
			select jsonb_agg(place order by place) into answer
			from private.list_survey_answer_places(shown.question) as place
			where answer @> to_jsonb(place);

			if jsonb_array_length(answer) > coalesce((shown.question ->> 'maxChoices')::numeric, jsonb_array_length(answer)) then
				raise exception 'submit_survey_response: question % takes at most % choices', shown_key, shown.question ->> 'maxChoices'
					using errcode = 'check_violation';
			end if;
		elsif not exists (
			select 1 from private.list_survey_answer_places(shown.question) as place where to_jsonb(place) = answer
		) then
			raise exception 'submit_survey_response: % is not an answer to question %', answer, shown_key using errcode = 'check_violation';
		end if;

		kept := kept || jsonb_build_object(shown_key, answer);
	end loop;

	if fill_mode = 'account' then
		select id into saved_response from public.survey_responses where survey_id = survey.id and member_id = answering_member;
	end if;

	if saved_response is not null then
		update public.survey_responses set answers = kept where id = saved_response;
		return;
	end if;

	if answering_member is null then
		perform private.limit_survey_answers_by_ip(survey.id);
	else
		insert into public.survey_participants (survey_id, member_id)
		values (survey.id, answering_member)
		on conflict do nothing;

		if not found then
			raise exception 'submit_survey_response: you already answered this survey' using errcode = 'unique_violation';
		end if;
	end if;

	insert into public.survey_responses (survey_id, mode, discord_handle, member_id, answers)
	values (
		survey.id,
		fill_mode,
		case when fill_mode = 'discord_name' then clean_name end,
		case when fill_mode = 'account' then answering_member end,
		kept
	);

	update public.surveys set response_count = response_count + 1 where id = survey.id;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. Reading the answers
-- ---------------------------------------------------------------------------------------------------

-- The results take filters now, so the function gets a second argument: the old one goes and its grants come back in
-- part 8.
drop function public.survey_results(bigint);

-- RPC: the numbers of a sent survey for its results, a con's "Enquête" page and "Wat leden willen" on Start, for anyone
-- with access to Inhoud; a draft, whose pages are not checked yet, or a survey that does not exist gives the numbers of
-- no responses. filters is a list of conditions (the shape at the top of this file) that every response
-- counted must meet, such as "question 4 is Nee"; an empty list counts every response. It gives, for those responses:
--   responses       how many there are;
--   complete        how many answered every question they were shown;
--   modes           how many were filled in anonymously, with a Discord name and signed in;
--   members         how many members are in the server;
--   audience_count  how many members got the push when it was sent;
--   people          for edit access only, every response that carries a name: its id, the name (the typed Discord
--                   name, or the member's name in account mode, because the redactie may not read the members table
--                   itself) and how it was filled in. Those people chose to answer with a name, so linking the name to
--                   the answers is what they asked for. Read access gets an empty list;
--   pages           per page in order: its key and how many people it showed to;
--   questions       per question and follow-up question in order: its key, how many answered it, and how many picked
--                   each answer it can have (list_survey_answer_places), none for an open question.
create function public.survey_results(target_survey bigint, filters jsonb default '[]')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
	survey public.surveys;
begin
	if private.access_level('content') = 'none' then
		raise exception 'survey_results: no access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if jsonb_typeof(filters) is distinct from 'array' then
		raise exception 'survey_results: filters is a list of conditions' using errcode = 'check_violation';
	end if;

	-- Only a sent survey: send_survey() checked its pages, which no longer change.
	select * into survey from public.surveys where id = target_survey and status <> 'draft';

	return (
		with counted as (
			select response.id, response.mode, response.member_id, response.discord_handle, response.answers
			from public.survey_responses as response
			where response.survey_id = survey.id
				and private.are_survey_conditions_met(response.answers, filters)
		),
		shown as (
			select counted.id, shown_question.page_key, shown_question.question ->> 'key' as question_key
			from counted
			cross join lateral private.find_shown_survey_pages(survey.pages, counted.answers) as shown_question
		),
		asked as (
			select listed.question, listed.page_place, listed.question_place, listed.follow_up_place
			from private.list_survey_questions(survey.pages) as listed
		)
		select jsonb_build_object(
			'responses', (select count(*) from counted),
			'complete', (
				select count(*)
				from counted
				where not exists (
					select 1 from shown where shown.id = counted.id and not counted.answers ? shown.question_key
				)
			),
			'modes', jsonb_build_object(
				'anonymous', (select count(*) from counted where mode = 'anonymous'),
				'discord_name', (select count(*) from counted where mode = 'discord_name'),
				'account', (select count(*) from counted where mode = 'account')
			),
			'members', (select count(*) from public.members where in_server),
			'audience_count', survey.audience_count,
			'people', case when private.access_level('content') <> 'edit' then '[]'::jsonb else coalesce((
				select jsonb_agg(jsonb_build_object('response', person.id, 'name', person.name, 'mode', person.mode) order by lower(person.name))
				from (
					select counted.id, coalesce(counted.discord_handle, member.discord_name, 'Verwijderd lid') as name, counted.mode
					from counted
					left join public.members as member on member.id = counted.member_id
					where counted.mode <> 'anonymous'
				) as person
			), '[]'::jsonb) end,
			'pages', coalesce((
				select jsonb_agg(jsonb_build_object(
					'key', page.value ->> 'key',
					'people', (select count(distinct shown.id) from shown where shown.page_key = page.value ->> 'key')
				) order by page.place)
				from jsonb_array_elements(survey.pages) with ordinality as page (value, place)
			), '[]'::jsonb),
			'questions', coalesce((
				select jsonb_agg(jsonb_build_object(
					'key', asked.question ->> 'key',
					'answered', (select count(*) from counted where counted.answers ? (asked.question ->> 'key')),
					'counts', coalesce((
						select jsonb_agg((
							select count(*) from counted where counted.answers -> (asked.question ->> 'key') @> to_jsonb(place)
						) order by place)
						from private.list_survey_answer_places(asked.question) as place
					), '[]'::jsonb)
				) order by asked.page_place, asked.question_place, asked.follow_up_place)
				from asked
			), '[]'::jsonb)
		)
	);
end;
$$;

-- RPC: the answers to one open question or open follow-up question of a survey, page by page, for anyone with access
-- to Inhoud. Of the responses that meet filters (as in survey_results), only those with an answer to question_key;
-- for a follow-up question with opened_by, only those whose answer to the question above it holds that answer ("Bij
-- een 2"); with search, only those whose answer holds that text, in any case. It gives the total, and from place skip
-- (from 0) at most size answers, each with its text, the answer to the question above it that opened it (null for a
-- question of its own), how it was filled in, and for edit access the name it carries (null when anonymous, and
-- always for read access). The order is the responses' random ids: the same every time, and it says nothing about who
-- answered when.
create function public.survey_open_answers(
	target_survey bigint,
	question_key text,
	filters jsonb default '[]',
	opened_by integer default null,
	search text default null,
	skip integer default 0,
	size integer default 8
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
	can_edit boolean := private.access_level('content') = 'edit';
	searched text := nullif(btrim(search), '');
	-- The question the asked one hangs under, or null when it is a question of its own.
	parent_key text;
begin
	if private.access_level('content') = 'none' then
		raise exception 'survey_open_answers: no access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if jsonb_typeof(filters) is distinct from 'array' then
		raise exception 'survey_open_answers: filters is a list of conditions' using errcode = 'check_violation';
	end if;

	if survey_open_answers.skip < 0 or survey_open_answers.size not between 1 and 1000 then
		raise exception 'survey_open_answers: skip is 0 or more, size 1 to 1000' using errcode = 'check_violation';
	end if;

	-- Only a sent survey, as in survey_results().
	select listed.parent ->> 'key'
	into parent_key
	from public.surveys as survey
	cross join lateral private.list_survey_questions(survey.pages) as listed
	where survey.id = target_survey
		and survey.status <> 'draft'
		and listed.question ->> 'key' = survey_open_answers.question_key;

	return (
		with matching as (
			select response.id, response.mode, response.member_id, response.discord_handle,
				response.answers ->> survey_open_answers.question_key as answer_text,
				response.answers -> parent_key as opening_answer
			from public.survey_responses as response
			where response.survey_id = target_survey
				and jsonb_typeof(response.answers -> survey_open_answers.question_key) = 'string'
				and private.are_survey_conditions_met(response.answers, filters)
				and (opened_by is null or response.answers -> parent_key @> to_jsonb(opened_by))
				and (searched is null or strpos(lower(response.answers ->> survey_open_answers.question_key), lower(searched)) > 0)
		)
		select jsonb_build_object(
			'total', (select count(*) from matching),
			'answers', coalesce((
				select jsonb_agg(jsonb_build_object(
					'text', answer_page.answer_text,
					'opened_by', answer_page.opening_answer,
					'mode', answer_page.mode,
					'name', case when can_edit and answer_page.mode <> 'anonymous'
						then coalesce(answer_page.discord_handle, member.discord_name, 'Verwijderd lid')
					end
				) order by answer_page.id)
				from (
					select * from matching order by matching.id offset survey_open_answers.skip limit survey_open_answers.size
				) as answer_page
				left join public.members as member on member.id = answer_page.member_id
			), '[]'::jsonb)
		)
	);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Sending
-- ---------------------------------------------------------------------------------------------------

-- "Vier vragen, twee minuten": the number of questions and half a minute per question (at least one), in words up to
-- twelve and in figures above, for the push. A follow-up question only shows after some answers, so it does not count.
create or replace function private.survey_length(question_count integer)
returns text
language sql
immutable
set search_path = ''
as $$
	select coalesce(
			(array['Eén', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes', 'Zeven', 'Acht', 'Negen', 'Tien', 'Elf', 'Twaalf'])[question_count],
			question_count::text
		)
		|| case when question_count = 1 then ' vraag, ' else ' vragen, ' end
		|| coalesce(
			(array['één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'])[duration.minutes],
			duration.minutes::text
		)
		|| case when duration.minutes = 1 then ' minuut' else ' minuten' end
	from (select greatest(1, ceil(question_count / 2.0))::integer as minutes) as duration;
$$;

-- RPC: sends a draft. It refuses a survey whose pages are not right (private.find_survey_problem), such as a rule that
-- looks at a question no longer there. It opens for answers, and every member in the audience who has an account gets
-- a notification that leads to the fill-in page; the trigger of migration send_push pushes it to whoever has the
-- dashboard as an app (and wants pushes about surveys). The survey keeps who it went to and how many members got the
-- notification; how many of them got a push, nobody can know. The groups: every member, who came to a meetup this
-- year, the staff (stand-staff and up), and for a survey about a con who was scanned at its stand and its staff.
create or replace function public.send_survey(target_survey bigint, audience public.survey_audience)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	survey public.surveys;
	problem text;
	question_count integer;
	reached integer;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into survey from public.surveys where id = target_survey for update;

	if survey.id is null or survey.status <> 'draft' then
		raise exception 'send_survey: not a concept' using errcode = 'check_violation';
	end if;

	if send_survey.audience in ('scanned', 'con_staff') and survey.event_id is null then
		raise exception 'send_survey: this group is only for a survey about a con' using errcode = 'check_violation';
	end if;

	problem := private.find_survey_problem(survey.pages);

	if problem is not null then
		raise exception 'send_survey: %', problem using errcode = 'check_violation';
	end if;

	if survey.closes_on < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'send_survey: the closing day is over' using errcode = 'check_violation';
	end if;

	select count(*) into question_count from private.list_survey_questions(survey.pages) as listed where listed.parent is null;

	insert into public.notifications (member_id, kind, title, body, href)
	select member.id, 'surveys', survey.title, private.survey_length(question_count) || '. Tik om mee te doen.',
		'/enquete/?id=' || survey.id
	from public.members as member
	where member.auth_user_id is not null
		and (
			send_survey.audience = 'everyone'
			or (send_survey.audience = 'staff' and member.rank <> 'member')
			or (send_survey.audience = 'meetup_visitors' and exists (
				select 1
				from public.signups as signup
				join public.events as event on event.id = signup.event_id
				where signup.member_id = member.id
					and signup.status = 'signed_up'
					and event.kind = 'meetup'
					and event.status = 'published'
					and event.starts_at < now()
					and event.starts_at >= date_trunc('year', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam'
			))
			or (send_survey.audience = 'scanned' and exists (
				select 1 from public.scans as scan where scan.event_id = survey.event_id and scan.member_id = member.id
			))
			or (send_survey.audience = 'con_staff' and exists (
				select 1 from public.staff where staff.event_id = survey.event_id and staff.member_id = member.id
			))
		);

	get diagnostics reached = row_count;

	update public.surveys
	set status = 'open',
		sent_by = private.current_member_id(),
		sent_at = now(),
		audience = send_survey.audience,
		audience_count = reached
	where id = survey.id;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 7. The survey after a con
-- ---------------------------------------------------------------------------------------------------

-- RPC for "Een enquête?": the draft "Hoe was <con>?" with the fixed questions after a con, each on a page of its own,
-- closing a week from today; or the con's survey that already exists. One function, so a survey never ends up with
-- only some of its questions. The fixed questions:
--   Vond je de stand leuk?     Ja, Neutraal, Nee
--   Wat deed je bij de stand?  every part of the con's programme, then Even hoi gezegd and Niets (several may be ticked)
--   Kom je volgend jaar weer?  Ja, Misschien, Nee
--   Wat kan beter?             open, may be skipped
-- The draft can still be changed under Inhoud before it is sent.
create or replace function public.create_con_survey(target_event bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	con public.events;
	survey_id bigint;
	activities jsonb;
	pages jsonb;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'create_con_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into con from public.events where id = target_event;

	if con.id is null or con.kind <> 'con' then
		raise exception 'create_con_survey: not a con' using errcode = 'check_violation';
	end if;

	select id into survey_id from public.surveys where event_id = con.id;

	if survey_id is not null then
		return survey_id;
	end if;

	-- The programme's parts once each, in the order of the day, leaving room for the two fixed choices.
	select coalesce(jsonb_agg(part.title order by part.first_start), '[]')
	into activities
	from (
		select item.title, min(item.starts_at) as first_start
		from public.programme_items as item
		where item.event_id = con.id
		group by item.title
		order by min(item.starts_at)
		limit 28
	) as part;

	select jsonb_agg(jsonb_build_object(
		'key', gen_random_uuid()::text,
		'title', '',
		'questions', jsonb_build_array(jsonb_build_object(
			'key', gen_random_uuid()::text,
			'kind', question.kind,
			'title', question.title,
			'isRequired', question.is_required,
			'items', question.items,
			'followUps', '[]'::jsonb
		) || question.settings)
	) order by question.place)
	into pages
	from (
		values
			(1, 'single', 'Vond je de stand leuk?', true, '["Ja", "Neutraal", "Nee"]'::jsonb, '{}'::jsonb),
			(2, 'multiple', 'Wat deed je bij de stand?', true, activities || '["Even hoi gezegd", "Niets"]'::jsonb, '{}'::jsonb),
			(3, 'single', 'Kom je volgend jaar weer?', true, '["Ja", "Misschien", "Nee"]'::jsonb, '{}'::jsonb),
			(4, 'open', 'Wat kan beter?', false, '[]'::jsonb, '{"isLong": true, "maxLength": 2000}'::jsonb)
	) as question (place, kind, title, is_required, items, settings);

	insert into public.surveys (title, event_id, closes_on, pages)
	values (left('Hoe was ' || con.name || '?', 120), con.id, (now() at time zone 'Europe/Amsterdam')::date + 7, pages)
	returning id into survey_id;

	return survey_id;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 8. Who may call what
-- ---------------------------------------------------------------------------------------------------

-- The helpers run inside the functions above, which run as their owner, so no role calls them itself.
revoke all on function
	private.list_survey_questions(jsonb),
	private.list_survey_answer_places(jsonb),
	private.is_survey_condition_met(jsonb, jsonb),
	private.are_survey_conditions_met(jsonb, jsonb),
	private.find_shown_survey_pages(jsonb, jsonb),
	private.find_survey_question_problem(jsonb, boolean),
	private.find_survey_problem(jsonb)
from public, anon, authenticated, service_role;

-- Reading the answers is for signed-in members, and the functions themselves check access to Inhoud. Inhoud with read
-- access reads the answers only through these two, without names: survey_responses stays for edit access and a
-- member's own response (its policy in migration create_surveys).
revoke all on function
	public.survey_results(bigint, jsonb),
	public.survey_open_answers(bigint, text, jsonb, integer, text, integer, integer)
from public, anon;

grant execute on function
	public.survey_results(bigint, jsonb),
	public.survey_open_answers(bigint, text, jsonb, integer, text, integer, integer)
to authenticated;

-- surveys: the pages are written like the title, by Inhoud with edit access while the survey is a draft (the policies
-- "Inhoud makes surveys" and "Inhoud changes concepts"), and read like the rest of a sent survey by anyone with the
-- link, also without an account ("Visitors read sent surveys"). Who it went to and how many got it are read by
-- signed-in members with the survey (the table-wide select grant), and only send_survey() writes them.
grant select (pages) on public.surveys to anon;
grant insert (pages), update (pages) on public.surveys to authenticated;
