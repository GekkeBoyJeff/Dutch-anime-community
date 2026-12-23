CREATE FUNCTION public.list_cons_editors()
  RETURNS TABLE (
    member_id bigint,
    name      text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where (select private.access_level('cons')) = 'edit'
		and member.auth_user_id is not null
		and private.member_access_level(member.id, 'cons') = 'edit'
	order by 2;
$function$;

GRANT ALL ON FUNCTION public.list_cons_editors() TO authenticated;