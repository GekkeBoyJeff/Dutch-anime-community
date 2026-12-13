-- The colour of a convention: Cons picks it in "Nieuwe conventie" and "Aanpassen" from a fixed set, the tints of the
-- design system, and the dashboard draws the square with the convention's short name ("DCC") and the ring of its
-- members' badges in it, so a convention is recognised by its colour on every screen.
--
-- 1. convention_colour: the fixed set, each named after its tint in the design system (src/design-system/theme.scss).
--    conventions.colour holds one, plum when nobody picked one, which every convention there is gets.
-- 2. my_badges() and my_next_con() also give the colour of the con's convention, plum for a con without one. A function
--    cannot change the columns it returns, so both are made again, with the same grants.


-- ---------------------------------------------------------------------------------------------------
-- 1. The colour of a convention
-- ---------------------------------------------------------------------------------------------------

-- In the order the dialog shows them.
create type public.convention_colour as enum ('plum', 'purple', 'blue', 'teal', 'green', 'yellow', 'orange', 'red');

alter table public.conventions
	add column colour public.convention_colour not null default 'plum';

-- Cons with edit access picks it in "Nieuwe conventie" and "Aanpassen" (the policies on conventions); select already
-- covers every column.
grant insert (colour), update (colour) on public.conventions to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The colour of a badge
-- ---------------------------------------------------------------------------------------------------

drop function public.my_badges();
drop function public.my_next_con();

-- One row per con where the signed-in member's card was scanned, newest first: the con, its convention's name, short
-- name and colour, and the Dutch day of the first scan there. A con without a convention gives its own name for both
-- names, and plum, the colour a convention has when nobody picked one.
create function public.my_badges()
returns table (
	event_id bigint,
	event_name text,
	convention_name text,
	short_name text,
	colour public.convention_colour,
	scanned_on date
)
language sql
stable
security definer
set search_path = ''
as $$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		coalesce(convention.colour, 'plum'),
		min(scan.scanned_on)
	from public.scans as scan
	join public.events as event on event.id = scan.event_id
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where scan.member_id = (select private.current_member_id())
		and event.kind = 'con'
	group by event.id, convention.id
	order by min(scan.scanned_on) desc, event.id desc;
$$;

-- The first published con by its start that has not ended (one that is on today counts) and where the signed-in
-- member was not scanned yet, with its convention's name, short name and colour as in my_badges(), its start, its end
-- (its start when it has none) and its place, which a published event always has. No row when there is none.
create function public.my_next_con()
returns table (
	event_id bigint,
	event_name text,
	convention_name text,
	short_name text,
	colour public.convention_colour,
	starts_at timestamptz,
	ends_at timestamptz,
	place text
)
language sql
stable
security definer
set search_path = ''
as $$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		coalesce(convention.colour, 'plum'),
		event.starts_at,
		coalesce(event.ends_at, event.starts_at),
		event.place
	from public.events as event
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where event.kind = 'con'
		and event.status = 'published'
		and coalesce(event.ends_at, event.starts_at) >= now()
		and not exists (
			select 1
			from public.scans as scan
			where scan.event_id = event.id and scan.member_id = (select private.current_member_id())
		)
	order by event.starts_at, event.id
	limit 1;
$$;

revoke all on function public.my_badges(), public.my_next_con() from public, anon, authenticated, service_role;
grant execute on function public.my_badges(), public.my_next_con() to authenticated;
