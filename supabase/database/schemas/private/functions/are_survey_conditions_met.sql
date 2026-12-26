-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.are_survey_conditions_met (
  answers    jsonb,
  conditions jsonb
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select coalesce(bool_and(private.is_survey_condition_met(answers -> (condition.value ->> 'questionKey'), condition.value)), true)
	from jsonb_array_elements(coalesce(conditions, '[]')) as condition (value);
$function$;