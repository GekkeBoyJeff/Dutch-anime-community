-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.web_developer_name()
  RETURNS text
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.first_name(held.member_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and private.access_level('content') <> 'none'
	order by held.granted_at
	limit 1;
$function$;

GRANT ALL ON FUNCTION public.web_developer_name() TO authenticated;