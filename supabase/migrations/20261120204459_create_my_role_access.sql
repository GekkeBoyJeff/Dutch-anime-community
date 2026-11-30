-- RPC for Start: what the signed-in member's own internal roles give, so Start can show "Nieuw voor jou" for a while
-- after a role is given. One row per role and module the role gives access to, with when the role was given.
-- module_access itself is only readable for Beheer, so this function is security definer and returns only the cells
-- of the caller's own roles; it never says what another member or another role has.
create function public.my_role_access()
returns table (
	internal_role public.internal_role,
	granted_at timestamptz,
	module public.dashboard_module,
	access public.access
)
language sql
stable
security definer
set search_path = ''
as $$
	select held.internal_role, held.granted_at, cell.module, cell.access
	from public.member_internal_roles as held
	join public.module_access as cell on cell.internal_role = held.internal_role
	where held.member_id = (select private.current_member_id())
		and cell.access <> 'none'
	order by held.granted_at desc, cell.module;
$$;

revoke all on function public.my_role_access() from public, anon, authenticated, service_role;
grant execute on function public.my_role_access() to authenticated;
