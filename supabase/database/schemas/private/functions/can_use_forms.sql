-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.can_use_forms()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.may_use_forms(private.current_member_id());
$function$;

COMMENT ON FUNCTION private.can_use_forms() IS 'Whether the signed-in member may use the forms of the site (may_use_forms()): the oyabun alone. The policies on forms and their conversations ask it as the signed-in member.';

GRANT ALL ON FUNCTION private.can_use_forms() TO authenticated;