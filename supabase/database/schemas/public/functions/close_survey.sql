-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.close_survey (
  target_survey bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'close_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	update public.surveys set status = 'closed' where id = target_survey and status = 'open';

	if not found then
		raise exception 'close_survey: not an open survey' using errcode = 'check_violation';
	end if;
end;
$function$;

COMMENT ON FUNCTION public.close_survey(bigint) IS 'Closes an open survey by hand, for Inhoud with edit access; the answers stay. Security definer because no role may write the status.';

GRANT ALL ON FUNCTION public.close_survey(bigint) TO authenticated;