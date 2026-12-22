-- The cons added from Discord and Heroes Made in Asia 2027 came in as events without their days (con_edition_days).
-- Without days the steps of an edition save nothing, not even a new photo, and a day that has gone by can no longer be
-- picked. Every con without days gets them here, with their blocks: each date from its start to its end, open from the
-- hour it starts to the hour it ends, in Dutch time.

with added_day as (
	insert into public.con_edition_days (event_id, day, opens_at, closes_at)
	select event.id, con_day::date, dutch.starts::time, dutch.ends::time
	from public.events as event
	cross join lateral (
		select
			event.starts_at at time zone 'Europe/Amsterdam' as starts,
			event.ends_at at time zone 'Europe/Amsterdam' as ends
	) as dutch
	cross join generate_series(dutch.starts::date::timestamp, dutch.ends::date::timestamp, interval '1 day') as con_day
	where event.kind = 'con'
		and event.starts_at is not null
		and event.ends_at is not null
		and not exists (
			select 1
			from public.con_edition_days as known
			where known.event_id = event.id
		)
	returning *
)
-- The blocks split each day as generate_blocks() does, which only a member of the event team may call.
insert into public.blocks (day_id, starts_at, ends_at)
select added_day.id, block_start, least(block_start + make_interval(mins => edition.block_minutes), day_end.closes)
from added_day
join public.con_editions as edition on edition.event_id = added_day.event_id
cross join lateral (
	select private.con_day_closes_at(row(added_day.*)::public.con_edition_days) as closes
) as day_end
cross join lateral generate_series(
	(added_day.day + added_day.opens_at) at time zone 'Europe/Amsterdam',
	day_end.closes - interval '1 second',
	make_interval(mins => edition.block_minutes)
) as block_start;
