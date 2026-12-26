-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.current_member_id()
  RETURNS bigint
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select id from public.members where auth_user_id = (select auth.uid());
$function$;

COMMENT ON FUNCTION private.current_member_id() IS 'The id of the signed-in member, or null, which most policies ask. Security definer so the lookup never depends on the policies on members, which ask it themselves through access_level(); its search_path is empty, so no look-alike table can stand in for members. Policies run as the signed-in member, so authenticated may execute it.';

GRANT ALL ON FUNCTION private.current_member_id() TO authenticated;

GRANT ALL ON FUNCTION private.current_member_id() TO service_role;