-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_survey_condition_met (
  answer    jsonb,
  condition jsonb
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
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
$function$;