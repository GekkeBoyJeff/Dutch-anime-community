-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.find_shown_survey_pages (
  pages   jsonb,
  answers jsonb
)
  RETURNS TABLE (
    page_key text,
    question jsonb
  )
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
	page_place integer := 0;
	next_place integer;
	page jsonb;
	asked jsonb;
	follow_up jsonb;
	-- The answers to the questions shown so far.
	shown_answers jsonb := '{}';
begin
	while page_place < jsonb_array_length(pages) loop
		page := pages -> page_place;

		if not private.are_survey_conditions_met(shown_answers, page -> 'rule' -> 'conditions') then
			select other.place - 1 into next_place
			from jsonb_array_elements(pages) with ordinality as other (value, place)
			where other.value ->> 'key' = page -> 'rule' ->> 'otherwisePageKey';

			page_place := case when next_place > page_place then next_place else page_place + 1 end;
			continue;
		end if;

		for asked in select value from jsonb_array_elements(page -> 'questions') loop
			page_key := page ->> 'key';
			question := asked;
			return next;

			if answers ? (asked ->> 'key') then
				shown_answers := shown_answers || jsonb_build_object(asked ->> 'key', answers -> (asked ->> 'key'));
			end if;

			for follow_up in select value from jsonb_array_elements(coalesce(asked -> 'followUps', '[]')) loop
				if private.is_survey_condition_met(shown_answers -> (asked ->> 'key'), follow_up -> 'showWhen') then
					question := follow_up;
					return next;

					if answers ? (follow_up ->> 'key') then
						shown_answers := shown_answers || jsonb_build_object(follow_up ->> 'key', answers -> (follow_up ->> 'key'));
					end if;
				end if;
			end loop;
		end loop;

		page_place := page_place + 1;
	end loop;
end;
$function$;