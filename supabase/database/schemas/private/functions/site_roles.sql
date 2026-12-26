-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.site_roles(bigint) IS 'The roles a member holds that build the site, editor and web developer, never another role such as treasurer. Only is_in_team() and team_members() call it, as the owner of the tables, so no role may execute it.';