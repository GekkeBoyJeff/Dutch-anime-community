-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.my_role_access()
  RETURNS TABLE (
    internal_role public.internal_role,
    granted_at    timestamp with time zone,
    module        public.dashboard_module,
    access        public.access
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select held.internal_role, held.granted_at, cell.module, cell.access
	from public.member_internal_roles as held
	join public.module_access as cell on cell.internal_role = held.internal_role
	where held.member_id = (select private.current_member_id())
		and cell.access <> 'none'
	order by held.granted_at desc, cell.module;
$function$;

COMMENT ON FUNCTION public.my_role_access() IS 'The modules each internal role of the signed-in member opens, with when the role was given. Security definer because only Beheer reads the access table; it returns only the cells of the caller''s own roles, never what another member or role has.';

GRANT ALL ON FUNCTION public.my_role_access() TO authenticated;