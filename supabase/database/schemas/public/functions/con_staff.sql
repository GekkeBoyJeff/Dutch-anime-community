CREATE FUNCTION public.con_staff (
  target_event bigint
)
  RETURNS TABLE (
    staff_id   bigint,
    member_id  bigint,
    name       text,
    handle     text,
    avatar_url text,
    rank       public.member_rank
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select staff.id, member.id, coalesce(member.display_name, member.discord_name, staff.name), member.discord_handle,
		member.discord_avatar_url, member.rank
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.event_id = target_event and private.can_see_con(target_event)
	order by staff.created_at, staff.id;
$function$;

GRANT ALL ON FUNCTION public.con_staff(bigint) TO authenticated;