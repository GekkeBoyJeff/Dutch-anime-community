-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.find_survey_problem (
  pages jsonb
)
  RETURNS text
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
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
$function$;