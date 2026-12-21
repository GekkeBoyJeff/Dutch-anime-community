CREATE FUNCTION public.search_thanks_members (
  search text
)
  RETURNS TABLE (
    member_id bigint,
    name      text,
    handle    text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_handle
	from public.members as member
	where private.access_level('content') = 'edit'
		and member.in_server
		and member.deleted_at is null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$function$;

GRANT ALL ON FUNCTION public.search_thanks_members(text) TO authenticated;