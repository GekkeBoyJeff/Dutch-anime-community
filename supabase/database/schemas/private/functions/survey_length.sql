-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.survey_length (
  question_count integer
)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select coalesce(
			(array['Eén', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes', 'Zeven', 'Acht', 'Negen', 'Tien', 'Elf', 'Twaalf'])[question_count],
			question_count::text
		)
		|| case when question_count = 1 then ' vraag, ' else ' vragen, ' end
		|| coalesce(
			(array['één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'])[duration.minutes],
			duration.minutes::text
		)
		|| case when duration.minutes = 1 then ' minuut' else ' minuten' end
	from (select greatest(1, ceil(question_count / 2.0))::integer as minutes) as duration;
$function$;