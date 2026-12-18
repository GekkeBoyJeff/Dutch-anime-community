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

GRANT ALL ON FUNCTION public.my_access() TO authenticated;