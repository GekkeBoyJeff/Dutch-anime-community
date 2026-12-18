CREATE FUNCTION private.member_access_level (
  target_member_id bigint,
  target_module    public.dashboard_module
)
  RETURNS public.access
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select case
		when target_module <> 'messages' then (
			select coalesce(max(cell.access), 'none')
			from public.module_access as cell
			join public.members as member on member.id = target_member_id
			where cell.module = target_module
				and (
					cell.rank = member.rank
					or cell.internal_role in (
						select held.internal_role
						from public.member_internal_roles as held
						where held.member_id = member.id
					)
				)
		)
		when private.may_open_messages(target_member_id) then 'edit'
		else 'none'
	end::public.access;
$function$;