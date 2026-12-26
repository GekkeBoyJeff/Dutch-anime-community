-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.con_staff(bigint) IS 'The names and photos of a con''s staff, for its Staff tab and roster, only for a con the caller may see as the event team or as its staff. Security definer because only Leden and Beheer read every row of the members table (any other member reads only their own), so this gives exactly that staff.';

GRANT ALL ON FUNCTION public.con_staff(bigint) TO authenticated;