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

COMMENT ON FUNCTION public.event_people(bigint) IS 'The names and photos of the people of one event: who signed up or waits, the hosts of its programme (of a part for the staff only to who may read that part) and who made it, only for someone signed in and only for an event the caller may see. Security definer because a member reads only their own row of the members table and only Leden and Beheer read everyone; who comes and who hosts is part of the event''s page, so this gives exactly those.';

GRANT ALL ON FUNCTION public.event_people(bigint) TO authenticated;