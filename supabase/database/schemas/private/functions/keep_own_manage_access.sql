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