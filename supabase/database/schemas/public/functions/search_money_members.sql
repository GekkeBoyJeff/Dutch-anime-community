CREATE FUNCTION public.search_money_members (
  search text
)
  RETURNS TABLE (
    member_id  bigint,
    name       text,
    avatar_url text,
    handle     text,
    rank       public.member_rank
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle,
		member.rank
	from public.members as member
	where private.access_level('money') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$function$;

GRANT ALL ON FUNCTION public.search_money_members(text) TO authenticated;