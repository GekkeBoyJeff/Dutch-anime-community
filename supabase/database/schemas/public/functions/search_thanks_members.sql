-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.search_thanks_members(text) IS 'Finds members in the server by name or username, for the names under a thank-you post, for Inhoud with edit access only. Security definer because access to Inhoud gives no read on the members table. It gives only what the choice needs: the member id, the name and the username, of at most eight members.';

GRANT ALL ON FUNCTION public.search_thanks_members(text) TO authenticated;