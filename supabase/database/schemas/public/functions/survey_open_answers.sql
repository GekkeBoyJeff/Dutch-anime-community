-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.survey_open_answers (
  target_survey bigint,
  question_key  text,
  filters       jsonb   DEFAULT '[]'::jsonb,
  opened_by     integer DEFAULT NULL::integer,
  search        text    DEFAULT NULL::text,
  skip          integer DEFAULT 0,
  size          integer DEFAULT 8
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION public.survey_open_answers(bigint,text,jsonb,integer,text,integer,integer) IS 'The answers to one open question, for anyone with access to Inhoud; only edit access gets the name an answer carries. They come in the order of the responses'' random ids: the same every time, and saying nothing about who answered when.';

GRANT ALL ON FUNCTION public.survey_open_answers(bigint, text, jsonb, integer, text, integer, integer) TO authenticated;