-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.list_survey_answer_places (
  question jsonb
)
  RETURNS SETOF integer
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select place
	from generate_series(1, case when question ->> 'kind' = 'rating' then (question ->> 'scaleMax')::numeric::integer else 0 end) as place
	union all
	select place
	from generate_series(0, case
		when question ->> 'kind' in ('single', 'multiple', 'yes_no', 'list')
			then jsonb_array_length(question -> 'items') + case when (question ->> 'hasOther')::boolean then 1 else 0 end - 1
		else -1
	end) as place;
$function$;