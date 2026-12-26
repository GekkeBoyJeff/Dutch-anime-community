-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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
	with caller as (
		select private.access_level('events') = 'edit' as is_event_team
	)
	select
		member.id,
		coalesce(member.display_name, member.discord_name),
		case when caller.is_event_team then member.discord_avatar_url end,
		case when caller.is_event_team then member.rank end
	from public.members as member
	cross join caller
	where private.current_member_id() is not null
		and exists (
			select 1
			from public.events as event
			where event.id = target_event
				and (event.status = 'published' or caller.is_event_team)
		)
		and (
			(
				caller.is_event_team
				and member.id in (select signup.member_id from public.signups as signup where signup.event_id = target_event)
			)
			or member.id in (
				select item.host_member_id
				from public.programme_items as item
				where item.event_id = target_event and (not item.is_staff_only or private.can_see_con(target_event))
			)
			or member.id = (select event.created_by from public.events as event where event.id = target_event)
		);
$function$;

COMMENT ON FUNCTION public.event_people(bigint) IS 'The people of one event by name, only for someone signed in and only for an event the caller may see: the hosts of its programme (of a part for the staff only to who may read that part) and who made it, for everyone; who signed up, waits or was offered a place only for the event team, whose Aanmeldingen lists them, because anyone with a Discord account can sign in. Their Discord photo and rank only for the event team too: no other screen draws them, and a Discord photo''s address holds the member''s Discord ID, which would tie a host to their face among who goes. Security definer because a member reads only their own row of the members table and only Leden and Beheer read everyone.';

GRANT ALL ON FUNCTION public.event_people(bigint) TO authenticated;