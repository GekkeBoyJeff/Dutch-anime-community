CREATE FUNCTION private.is_in_team (
  target_member bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.members as member
		where member.id = target_member
			and (member.rank <> 'member' or private.site_roles(member.id) <> '{}')
	);
$function$;