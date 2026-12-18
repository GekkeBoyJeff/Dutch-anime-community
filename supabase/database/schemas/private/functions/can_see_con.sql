CREATE FUNCTION private.can_see_con (
  target_event bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select private.access_level('events') = 'edit' or private.is_con_staff(target_event);
$function$;

GRANT ALL ON FUNCTION private.can_see_con(bigint) TO authenticated;