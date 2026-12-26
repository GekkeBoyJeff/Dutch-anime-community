-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_signups()
  RETURNS TABLE (
    id               bigint,
    event_id         bigint,
    member_id        bigint,
    status           public.signup_status,
    created_at       timestamp with time zone,
    offer_expires_at timestamp with time zone
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	with caller as (
		select private.current_member_id() as member_id, private.access_level('events') = 'edit' as is_event_team
	)
	select
		signup.id,
		signup.event_id,
		case when caller.is_event_team or signup.member_id = caller.member_id then signup.member_id end,
		signup.status,
		signup.created_at,
		case when caller.is_event_team or signup.member_id = caller.member_id then signup.offer_expires_at end
	from public.signups as signup
	join public.events as event on event.id = signup.event_id
	cross join caller
	where event.status = 'published' or caller.is_event_team;
$function$;

COMMENT ON FUNCTION public.list_signups() IS 'Every sign-up of the events the caller may see (published, or every event for the event team), so the dashboard counts who comes, waits or was offered a place and finds the reader''s own place on the waiting list. The member and the end of an offer only on the reader''s own sign-ups, and on every one for the event team; anyone else gets no member id, because a member id names who goes wherever that member hosts or made an event. Security definer because a member reads only their own rows of signups.';

GRANT ALL ON FUNCTION public.list_signups() TO authenticated;