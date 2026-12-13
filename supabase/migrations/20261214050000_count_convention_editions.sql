-- "Edities" of a convention under Cons shows per edition only what the system counts: its staff, the members whose card
-- was scanned there and its costs, with their average on top. The staff and the scans are for the event team and an
-- edition's own staff, the costs for Geld and the event team (RLS), and someone with Cons may have neither; so Cons gets
-- the three numbers per edition through one function, which hands out counts and a sum, never a row or a name.


-- RPC: per edition of the convention, the size of its staff (members and names), how many members' cards were scanned
-- there and what it cost in cents, null when no cost is booked for it. A card counts once per member per day of the
-- edition (the unique key on scans), so a member scanned on both days of a con counts twice. Only for whoever may open
-- Cons, and only the editions whose event they may see (published, or a draft for the event team), as the convention's
-- page lists them.
--
-- SECURITY DEFINER because a member with Cons may not read the staff, the scans or the costs themselves.
create function public.convention_edition_numbers(target_convention bigint)
returns table (event_id bigint, staff_count integer, scanned_members integer, costs_cents bigint)
language sql
stable
security definer
set search_path = ''
as $$
	select
		edition.event_id,
		(select count(*)::integer from public.staff where staff.event_id = edition.event_id),
		(select count(*)::integer from public.scans where scans.event_id = edition.event_id),
		(select sum(cost.amount_cents)::bigint from public.costs as cost where cost.event_id = edition.event_id)
	from public.con_editions as edition
	join public.events as event on event.id = edition.event_id
	where edition.convention_id = target_convention
		and (select private.access_level('cons')) <> 'none'
		and (event.status = 'published' or (select private.access_level('events')) = 'edit');
$$;

revoke all on function public.convention_edition_numbers(bigint) from public, anon, authenticated, service_role;
grant execute on function public.convention_edition_numbers(bigint) to authenticated;
