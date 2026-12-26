-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.keep_own_manage_access()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
	access_left public.access;
begin
	if current_user <> 'authenticated' or old.member_id <> private.current_member_id() then
		return old;
	end if;

	select coalesce(max(cell.access), 'none')
	into access_left
	from public.module_access as cell
	join public.members as member on member.id = old.member_id
	where cell.module = 'manage'
		and (
			cell.rank = member.rank
			or cell.internal_role in (
				select held.internal_role
				from public.member_internal_roles as held
				where held.member_id = member.id and held.internal_role <> old.internal_role
			)
		);

	if access_left <> 'edit' then
		raise exception 'member_internal_roles: you cannot take away your own access to Beheer'
			using errcode = 'check_violation';
	end if;
	return old;
end;
$function$;

COMMENT ON FUNCTION private.keep_own_manage_access() IS 'Trigger on member_internal_roles that refuses taking away a member''s own role when that role is what gives them edit access to Beheer. It is security invoker on purpose: current_user is then the role of the request, so only a removal by the signed-in member through the browser is checked, and the functions of this database that remove roles for a good reason (deleting an account) run as their owner and pass.';