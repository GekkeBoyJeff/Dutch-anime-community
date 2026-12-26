-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.protect_fixed_access_cells()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
	fixed public.access;
begin
	if tg_op = 'DELETE' then
		if private.fixed_access(old.rank, old.internal_role, old.module) is not null then
			raise exception 'module_access: the % cell is fixed and cannot be removed', old.module
				using errcode = 'check_violation';
		end if;
		return old;
	end if;

	if tg_op = 'UPDATE' and (
		new.rank is distinct from old.rank
		or new.internal_role is distinct from old.internal_role
		or new.module <> old.module
	) then
		raise exception 'module_access: a cell cannot move; change its access instead'
			using errcode = 'check_violation';
	end if;

	fixed := private.fixed_access(new.rank, new.internal_role, new.module);
	if fixed is not null and new.access <> fixed then
		raise exception 'module_access: the % cell is fixed at %', new.module, fixed
			using errcode = 'check_violation';
	end if;
	return new;
end;
$function$;

COMMENT ON FUNCTION private.protect_fixed_access_cells() IS 'Trigger on module_access that keeps the fixed cells (fixed_access) as they are and every cell in its place, whoever inserts, updates or deletes a row: save_module_access() for Beheer or a migration, since no role has a write grant on the table. A cell may change its access, never its rank, internal role or module, and a fixed cell can be neither changed nor deleted row by row; a TRUNCATE fires no row trigger, so this one does not stop it.';