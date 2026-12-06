-- A survey question's choices are called `items`, like the list of every component that shows one, so the column
-- survey_questions.options becomes items. Postgres takes the column's grants and the checks on it along by itself. Three
-- functions name the column inside their plpgsql body, which Postgres reads only when they run: they are replaced below
-- with the same body reading `items`, and replacing a function keeps its grants. The helper that checks every choice is
-- named after items too. The stored questions and answers stay as they are; only names change.

alter table public.survey_questions rename column options to items;


-- ---------------------------------------------------------------------------------------------------
-- 1. The check on the choices
-- ---------------------------------------------------------------------------------------------------

-- The check calls the helper, so the check goes first and comes back with the renamed helper. Every stored question
-- passed the same check before, so adding it again changes nothing.
alter table public.survey_questions drop constraint survey_questions_options_check;
drop function private.are_survey_options_valid(text[]);

-- Whether every choice of a choice question is a short line of text. A check constraint cannot hold a query, so this
-- small function looks at the array.
create function private.are_survey_items_valid(items text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(char_length(trim(item)) between 1 and 100), true)
	from unnest(items) as item;
$$;

revoke all on function private.are_survey_items_valid(text[]) from public, anon, authenticated, service_role;

-- The check on survey_questions.items calls this while an editor inserts a question, so it runs as that editor.
grant execute on function private.are_survey_items_valid(text[]) to authenticated;

alter table public.survey_questions
	add constraint survey_questions_items_check check (cardinality(items) <= 30 and private.are_survey_items_valid(items));


-- ---------------------------------------------------------------------------------------------------
-- 2. The functions that read the column
-- ---------------------------------------------------------------------------------------------------

-- RPC: stores a filled-in survey, from a signed-in member or a visitor without an account. answers is an object from
-- question id to answer: a choice's place (single), a list of places (multiple), 1 to 5 (rating) or text (open); a
-- skipped question is left out or null. discord_name is the name typed for the discord_name way. The survey must be
-- open and allow the way. A signed-in member answers once: a second time is refused, except in account mode, where
-- the same call changes the member's earlier answers. Without an account, account mode is refused and the limit per
-- internet address applies.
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
	question public.survey_questions;
	answer jsonb;
	saved_response uuid;
	picked smallint[];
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
		where not exists (
			select 1 from public.survey_questions as known where known.survey_id = survey.id and known.id::text = answered.key
		)
	) then
		raise exception 'submit_survey_response: answers must be an object of this survey''s questions'
			using errcode = 'check_violation';
	end if;

	if fill_mode = 'account' then
		select id into saved_response from public.survey_responses where survey_id = survey.id and member_id = answering_member;
	end if;

	if saved_response is not null then
		delete from public.survey_answers where response_id = saved_response;
	else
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

		insert into public.survey_responses (survey_id, mode, discord_handle, member_id)
		values (
			survey.id,
			fill_mode,
			case when fill_mode = 'discord_name' then clean_name end,
			case when fill_mode = 'account' then answering_member end
		)
		returning id into saved_response;

		update public.surveys set response_count = response_count + 1 where id = survey.id;
	end if;

	for question in select * from public.survey_questions where survey_id = survey.id loop
		answer := answers -> question.id::text;

		if answer is null or answer = 'null'::jsonb or answer = '[]'::jsonb or answer = '""'::jsonb then
			if question.is_required then
				raise exception 'submit_survey_response: question % needs an answer', question.id using errcode = 'check_violation';
			end if;
			continue;
		end if;

		if question.kind in ('single', 'multiple') then
			if question.kind = 'single' and jsonb_typeof(answer) = 'number' then
				answer := jsonb_build_array(answer);
			end if;

			if jsonb_typeof(answer) <> 'array'
				or (question.kind = 'single' and jsonb_array_length(answer) <> 1)
				or exists (
					select 1
					from jsonb_array_elements(answer) as item (value)
					where case
						when jsonb_typeof(item.value) <> 'number' then true
						else item.value::numeric <> trunc(item.value::numeric)
							or item.value::numeric not between 0 and cardinality(question.items) - 1
					end
				) then
				raise exception 'submit_survey_response: not a choice of question %', question.id using errcode = 'check_violation';
			end if;

			select array_agg(distinct item.value::smallint order by item.value::smallint) into picked
			from jsonb_array_elements_text(answer) as item (value);

			insert into public.survey_answers (response_id, question_id, choices) values (saved_response, question.id, picked);
		elsif question.kind = 'rating' then
			if jsonb_typeof(answer) <> 'number' then
				raise exception 'submit_survey_response: a score is 1 to 5' using errcode = 'check_violation';
			end if;

			if answer::numeric not in (1, 2, 3, 4, 5) then
				raise exception 'submit_survey_response: a score is 1 to 5' using errcode = 'check_violation';
			end if;

			insert into public.survey_answers (response_id, question_id, rating)
			values (saved_response, question.id, answer::smallint);
		else
			if jsonb_typeof(answer) <> 'string' or char_length(trim(answer #>> '{}')) > 2000 then
				raise exception 'submit_survey_response: an open answer is at most 2000 characters' using errcode = 'check_violation';
			end if;

			-- Only spaces counts as skipped.
			if trim(answer #>> '{}') = '' then
				if question.is_required then
					raise exception 'submit_survey_response: question % needs an answer', question.id using errcode = 'check_violation';
				end if;
				continue;
			end if;

			insert into public.survey_answers (response_id, question_id, text_answer)
			values (saved_response, question.id, trim(answer #>> '{}'));
		end if;
	end loop;
end;
$$;

-- RPC: the numbers of a survey for Resultaten and for "Wat leden willen" on Start, for anyone with access to Inhoud.
-- Per question in order: how many answered it, and for a choice or a score how many picked each choice (single and
-- multiple, in the order of the items) or each score (1 to 5). For the tab Wie and the csv: how many answered
-- anonymously, and, for edit access only, per other response its id and name (the typed Discord name, or the member's
-- name in account mode), because the redactie may not read the members table itself. Those people chose to answer with
-- a name, so linking the name to the answers is what they asked for. The open answers themselves are read from
-- survey_answers, which RLS gives the same people.
create or replace function public.survey_results(target_survey bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if private.access_level('content') = 'none' then
		raise exception 'survey_results: no access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	return jsonb_build_object(
		'responses', (select count(*) from public.survey_responses where survey_id = target_survey),
		'members', (select count(*) from public.members where in_server),
		'anonymous', (select count(*) from public.survey_responses where survey_id = target_survey and mode = 'anonymous'),
		-- The names only for edit access (the tab Wie and the csv); read access gets the numbers alone.
		'people', case when private.access_level('content') <> 'edit' then '[]'::jsonb else coalesce((
			select jsonb_agg(jsonb_build_object('response', person.id, 'name', person.name, 'mode', person.mode) order by lower(person.name))
			from (
				select response.id, coalesce(response.discord_handle, member.discord_name, 'Verwijderd lid') as name, response.mode
				from public.survey_responses as response
				left join public.members as member on member.id = response.member_id
				where response.survey_id = target_survey and response.mode <> 'anonymous'
			) as person
		), '[]'::jsonb) end,
		'questions', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', question.id,
				'answered', (select count(*) from public.survey_answers as answer where answer.question_id = question.id),
				'counts', case
					when question.kind in ('single', 'multiple') then (
						select jsonb_agg((
							select count(*) from public.survey_answers as answer
							where answer.question_id = question.id and (place - 1)::smallint = any (answer.choices)
						) order by place)
						from generate_series(1, cardinality(question.items)) as place
					)
					when question.kind = 'rating' then (
						select jsonb_agg((
							select count(*) from public.survey_answers as answer
							where answer.question_id = question.id and answer.rating = score
						) order by score)
						from generate_series(1, 5) as score
					)
					else '[]'::jsonb
				end
			) order by question.position, question.id)
			from public.survey_questions as question
			where question.survey_id = target_survey
		), '[]'::jsonb)
	);
end;
$$;

-- RPC for "Een enquête?": the concept "Hoe was <con>?" with the fixed questions after a con, closing a week from today,
-- or the con's survey that already exists. One function, so a survey never ends up with only some of its questions.
-- The fixed questions:
--   Vond je de stand leuk?     Ja, Neutraal, Nee
--   Wat deed je bij de stand?  every part of the con's programme, then Even hoi gezegd and Niets (several may be ticked)
--   Kom je volgend jaar weer?  Ja, Misschien, Nee
--   Wat kan beter?             open, may be skipped
-- The concept can still be changed under Inhoud before it is sent.
create or replace function public.create_con_survey(target_event bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	con public.events;
	survey_id bigint;
	activities text[];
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

	insert into public.surveys (title, event_id, closes_on)
	values (left('Hoe was ' || con.name || '?', 120), con.id, (now() at time zone 'Europe/Amsterdam')::date + 7)
	returning id into survey_id;

	-- The programme's parts once each, in the order of the day, leaving room for the two fixed choices.
	select coalesce(array_agg(part.title order by part.first_start), '{}')
	into activities
	from (
		select item.title, min(item.starts_at) as first_start
		from public.programme_items as item
		where item.event_id = con.id
		group by item.title
		order by min(item.starts_at)
		limit 28
	) as part;

	insert into public.survey_questions (survey_id, position, kind, title, items, is_required)
	values
		(survey_id, 0, 'single', 'Vond je de stand leuk?', array['Ja', 'Neutraal', 'Nee'], true),
		(survey_id, 1, 'multiple', 'Wat deed je bij de stand?', activities || array['Even hoi gezegd', 'Niets'], true),
		(survey_id, 2, 'single', 'Kom je volgend jaar weer?', array['Ja', 'Misschien', 'Nee'], true),
		(survey_id, 3, 'open', 'Wat kan beter?', '{}', false);

	return survey_id;
end;
$$;
