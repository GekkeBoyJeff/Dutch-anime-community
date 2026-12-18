CREATE FUNCTION private.can_delete_notes()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select coalesce(private.current_rank() in ('head_yakuza', 'oyabun'), false) or private.is_web_developer();
$function$;

GRANT ALL ON FUNCTION private.can_delete_notes() TO authenticated;