CREATE FUNCTION private.can_use_forms()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.may_use_forms(private.current_member_id());
$function$;

GRANT ALL ON FUNCTION private.can_use_forms() TO authenticated;