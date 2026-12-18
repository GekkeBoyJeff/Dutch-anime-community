CREATE FUNCTION private.fixed_access (
  cell_rank          public.member_rank,
  cell_internal_role public.internal_role,
  cell_module        public.dashboard_module
)
  RETURNS public.access
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select case
		when cell_module in ('start', 'me') and cell_rank is not null then 'edit'
		when cell_module in ('start', 'me') then 'none'
		when cell_module = 'manage' and cell_rank = 'oyabun' then 'edit'
	end::public.access;
$function$;