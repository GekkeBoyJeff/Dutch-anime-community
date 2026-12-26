-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.current_rank()
  RETURNS public.member_rank
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select rank from public.members where auth_user_id = (select auth.uid());
$function$;

GRANT ALL ON FUNCTION private.current_rank() TO authenticated;