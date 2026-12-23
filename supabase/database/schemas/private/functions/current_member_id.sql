CREATE FUNCTION private.current_member_id()
  RETURNS bigint
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select id from public.members where auth_user_id = (select auth.uid());
$function$;

GRANT ALL ON FUNCTION private.current_member_id() TO authenticated;

GRANT ALL ON FUNCTION private.current_member_id() TO service_role;