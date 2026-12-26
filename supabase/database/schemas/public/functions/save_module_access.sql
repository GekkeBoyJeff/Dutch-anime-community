-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.save_module_access (
  changes jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	change record;
begin
	if private.access_level('manage') <> 'edit' then
		raise exception 'save_module_access: only Beheer with edit access changes the access table'
			using errcode = 'insufficient_privilege';
	end if;

	for change in
		select item.id, item.access
		from jsonb_to_recordset(changes) as item (id bigint, access public.access)
	loop
		if private.current_rank() is distinct from 'oyabun' and exists (
			select 1 from public.module_access as cell
			where cell.id = change.id and cell.internal_role = 'web_developer' and cell.access <> change.access
		) then
			raise exception 'save_module_access: only the oyabun changes what web_developer opens'
				using errcode = 'insufficient_privilege';
		end if;

		update public.module_access as cell
		set access = change.access
		where cell.id = change.id;

		if not found then
			raise exception 'save_module_access: there is no cell %', change.id
				using errcode = 'no_data_found';
		end if;
	end loop;

	if private.access_level('manage') <> 'edit' then
		raise exception 'save_module_access: you cannot take away your own access to Beheer'
			using errcode = 'check_violation';
	end if;
end;
$function$;

COMMENT ON FUNCTION public.save_module_access(jsonb) IS 'Changes cells of the access table for Beheer with edit access, all together or none, and lets only the oyabun change what web_developer opens. A function and not an update policy, because one check needs what RLS cannot express: after all the changes the caller must still have edit access to Beheer. Security definer because the browser has no update grant on module_access.';

GRANT ALL ON FUNCTION public.save_module_access(jsonb) TO authenticated;