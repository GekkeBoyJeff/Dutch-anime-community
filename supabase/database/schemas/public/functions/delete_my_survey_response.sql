-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.delete_my_survey_response (
  target_survey bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	answering_member bigint := private.current_member_id();
begin
	if answering_member is null then
		raise exception 'delete_my_survey_response: sign in first' using errcode = 'insufficient_privilege';
	end if;

	delete from public.survey_responses where survey_id = target_survey and member_id = answering_member;

	if not found then
		raise exception 'delete_my_survey_response: no answers of yours to remove' using errcode = 'no_data_found';
	end if;

	delete from public.survey_participants where survey_id = target_survey and member_id = answering_member;
	update public.surveys set response_count = response_count - 1 where id = target_survey;
end;
$function$;

COMMENT ON FUNCTION public.delete_my_survey_response(bigint) IS 'Removes the signed-in member''s own answers given with their account, so they can answer again; always possible, also after closing. Anonymous answers cannot be found, so they stay.';

GRANT ALL ON FUNCTION public.delete_my_survey_response(bigint) TO authenticated;