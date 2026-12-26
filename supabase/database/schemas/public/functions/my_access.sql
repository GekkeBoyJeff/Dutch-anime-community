-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.my_access()
  RETURNS TABLE (
    module public.dashboard_module,
    access public.access
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select dashboard.module, private.access_level(dashboard.module)
	from unnest(enum_range(null::public.dashboard_module)) as dashboard (module)
	order by dashboard.module;
$function$;

COMMENT ON FUNCTION public.my_access() IS 'The signed-in member''s access to every module, for the menu and the buttons, which only shape the screen: the policies still decide what is allowed. Security invoker, because access_level() does the lookup and this needs no other rights.';

GRANT ALL ON FUNCTION public.my_access() TO authenticated;