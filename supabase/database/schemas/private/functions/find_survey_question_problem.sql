-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.find_survey_question_problem (
  question     jsonb,
  is_follow_up boolean
)
  RETURNS text
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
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
$function$;