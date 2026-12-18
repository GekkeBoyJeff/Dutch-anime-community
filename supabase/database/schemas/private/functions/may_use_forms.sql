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