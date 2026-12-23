CREATE FUNCTION public.event_people (
  target_event bigint
)
  RETURNS TABLE (
    member_id  bigint,
    name       text,
    avatar_url text,
    rank       public.member_rank
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.current_member_id() is not null
		and exists (
			select 1
			from public.events as event
			where event.id = target_event
				and (event.status = 'published' or private.access_level('events') = 'edit')
		)
		and (
			member.id in (select signup.member_id from public.signups as signup where signup.event_id = target_event)
			or member.id in (
				select item.host_member_id
				from public.programme_items as item
				where item.event_id = target_event and (not item.is_staff_only or private.can_see_con(target_event))
			)
			or member.id = (select event.created_by from public.events as event where event.id = target_event)
		);
$function$;

GRANT ALL ON FUNCTION public.event_people(bigint) TO authenticated;