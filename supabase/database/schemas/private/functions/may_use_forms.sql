-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.may_use_forms (
  target_member_id bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select coalesce((select rank = 'oyabun' from public.members where id = target_member_id), false);
$function$;

COMMENT ON FUNCTION private.may_use_forms(bigint) IS 'Whether a member may read, answer, mark and remove the forms of the site: the oyabun alone. Written for any member, so a notification can find them, and can_use_forms() asks it for the signed-in one, so the rule is written once; security definer, so it reads the rank whoever asks.';