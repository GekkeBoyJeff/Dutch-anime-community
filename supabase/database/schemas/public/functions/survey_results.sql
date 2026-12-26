-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.survey_results (
  target_survey bigint,
  filters       jsonb  DEFAULT '[]'::jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION public.survey_results(bigint,jsonb) IS 'The numbers of a sent survey, for anyone with access to Inhoud. Only edit access also gets, per response that carries a name, its id and that name, because the redactie may not read the members table itself; those people chose to answer with a name, so linking the name to the answers is what they asked for. Read access gets the numbers without names.';

GRANT ALL ON FUNCTION public.survey_results(bigint, jsonb) TO authenticated;