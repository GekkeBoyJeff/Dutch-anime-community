CREATE FUNCTION private.is_web_developer()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.member_internal_roles as held
		where held.member_id = private.current_member_id() and held.internal_role = 'web_developer'
	);
$function$;

GRANT ALL ON FUNCTION private.is_web_developer() TO authenticated;