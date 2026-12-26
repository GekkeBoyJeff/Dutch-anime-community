-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_survey_open (
  survey public.surveys
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select survey.status = 'open'
		and now() < ((survey.closes_on + 1)::timestamp at time zone 'Europe/Amsterdam');
$function$;