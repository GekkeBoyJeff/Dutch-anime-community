-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.fixed_access(public.member_rank,public.internal_role,public.dashboard_module) IS 'The cells of the access table that nobody may change, or null for a cell Beheer sets: Start and Jij are edit for every rank and none for every internal role, and the oyabun keeps edit on Beheer. Nobody may take away their own Beheer, so nobody may take the oyabun''s either: otherwise someone else with edit on Beheer could lock the oyabun out of the one place only they can act in.';