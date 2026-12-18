CREATE FUNCTION private.site_roles (
  target_member bigint
)
  RETURNS public.internal_role[]
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select coalesce(array_agg(held.internal_role order by held.internal_role), '{}')
	from public.member_internal_roles as held
	where held.member_id = target_member and held.internal_role in ('editor', 'web_developer');
$function$;