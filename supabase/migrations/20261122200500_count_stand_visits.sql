-- "349 standbezoeken" under Geweest (DS6-20 1.1, 1.3): every member sees how many cards were scanned at the stand of a
-- con that is over. The scans themselves stay private (RLS on scans: only the event team, the con's staff and the
-- member whose card it is read them), so this function hands out only the number per con, never a row or a name.


-- RPC: the stand visits of each con in `event_ids` that is over: one row per con with the number of cards scanned
-- there. A card counts once per day (one scan per member per day), so this is the number of visits. Only cons the
-- caller may see (published, or a concept for the event team) and only for someone signed in.
--
-- SECURITY DEFINER because a member may not read the scans; it returns counts only, so nothing about who visited
-- leaves the database.
create function public.stand_visits(event_ids bigint[])
returns table (event_id bigint, visits integer)
language sql
stable
security definer
set search_path = ''
as $$
	select event.id, count(scan.id)::integer
	from public.events as event
	left join public.scans as scan on scan.event_id = event.id
	where event.id = any(event_ids)
		and private.current_member_id() is not null
		and event.kind = 'con'
		and (event.status = 'published' or private.access_level('events') = 'edit')
		and coalesce(event.ends_at, event.starts_at) < now()
	group by event.id;
$$;

revoke all on function public.stand_visits(bigint[]) from public, anon, authenticated, service_role;
grant execute on function public.stand_visits(bigint[]) to authenticated;
