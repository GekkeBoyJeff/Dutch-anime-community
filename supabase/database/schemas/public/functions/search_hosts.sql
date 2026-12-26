-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.search_hosts (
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
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle, member.rank
	from public.members as member
	where private.access_level('events') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$function$;

COMMENT ON FUNCTION public.search_hosts(text) IS 'Finds members by name or Discord handle, to pick the host of a programme part, for the event team only. Security definer because the event team may not read the members table.';

GRANT ALL ON FUNCTION public.search_hosts(text) TO authenticated;