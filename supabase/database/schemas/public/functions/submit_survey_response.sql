-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.submit_survey_response (
  target_survey bigint,
  fill_mode     public.survey_fill_mode,
  answers       jsonb,
  discord_name  text                    DEFAULT NULL::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION public.submit_survey_response(bigint,public.survey_fill_mode,jsonb,text) IS 'Stores a filled-in survey, from a signed-in member or a visitor without an account, while the survey is open and in a way it allows. A signed-in member has one response per survey: in account mode the same call changes their earlier answers given with the account, and after a response given anonymously or with a Discord name any further one is refused; without an account, account mode is refused and the limit per internet address applies. Security definer because nobody writes responses directly, and the one link between a member and an anonymous response exists only inside this function while it runs.';

GRANT ALL ON FUNCTION public.submit_survey_response(bigint, public.survey_fill_mode, jsonb, text) TO anon;

GRANT ALL ON FUNCTION public.submit_survey_response(bigint, public.survey_fill_mode, jsonb, text) TO authenticated;