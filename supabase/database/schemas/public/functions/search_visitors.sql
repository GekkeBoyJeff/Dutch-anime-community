-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.search_visitors (
  target_event bigint,
  search       text
)
  RETURNS TABLE (
    member_id bigint,
    name      text,
    handle    text,
    photo_url text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_handle, member.card_photo_url
	from public.members as member
	where private.can_scan(target_event)
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and member.discord_handle ilike '%' || trim(search) || '%'
	order by member.discord_handle
	limit 10;
$function$;

GRANT ALL ON FUNCTION public.search_visitors(bigint, text) TO authenticated;