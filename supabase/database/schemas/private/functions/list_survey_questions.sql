-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.list_survey_questions (
  pages jsonb
)
  RETURNS TABLE (
    page_key        text,
    page_place      bigint,
    question_place  bigint,
    follow_up_place bigint,
    question        jsonb,
    parent          jsonb
  )
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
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
$function$;