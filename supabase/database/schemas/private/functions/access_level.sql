CREATE FUNCTION private.access_level (
  target_module public.dashboard_module
)
  RETURNS public.access
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.member_access_level(private.current_member_id(), target_module);
$function$;

GRANT ALL ON FUNCTION private.access_level(public.dashboard_module) TO authenticated;