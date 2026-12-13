-- "Nieuwe editie" on a convention makes its next edition at once: a con under Evenementen as a draft, linked to the
-- convention, with what stays the same from one edition to the next taken over from the edition the dialog shows (the
-- stand and the staff entrance, the con ticket and its link, how long a block is and how many people stand in one, the
-- opening hours of its days) and the blocks of every day made. Its staff, roster, sign-ups and packing list start
-- empty: every thing to bring belongs to someone on the staff. The event, its edition, its days and their blocks are
-- made together or not at all, so it is one function.


-- RPC for the event team: makes a new edition of the convention of `source_edition` (an edition's event id) from its
-- name, the last part of its address on the site and its first and last day, taking over from that edition, and
-- returns the new event id. The browser passes the edition its dialog shows, so what it says is taken over is what is
-- taken over; it makes the address from the name and tries the next one when it is taken (the unique slug refuses it
-- with 23505). Day by day the new edition gets the opening hours of the source's day in the same place, and any further
-- day those of its last day; the event starts at the first opening and ends at the last closing, in Dutch time. Its
-- place is the source's, else the convention's.
-- It refuses a last day before the first or more than 7 days (check_violation), a source that is no edition of a
-- convention (no_data_found), and a source without days, which has no opening hours to take over (check_violation,
-- "the source edition has no days", which the dashboard says in its own words).
--
-- SECURITY INVOKER: everything it writes, the event team may write itself (RLS on events, con_editions and
-- con_edition_days; generate_blocks() asks the same), so anyone else is refused as when they make a con by hand.
create function public.create_convention_edition(
	source_edition bigint,
	edition_name text,
	edition_slug text,
	first_day date,
	last_day date
)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
	day_count integer := last_day - first_day + 1;
	-- The source edition's row in con_editions, with its place (else the convention's) as `place`.
	source record;
	opening_times time[];
	closing_times time[];
	new_event bigint;
	new_day bigint;
begin
	if last_day < first_day or day_count > 7 then
		raise exception 'create_convention_edition: the days run forward, at most 7 of them' using errcode = 'check_violation';
	end if;

	select edition.*, coalesce(event.place, convention.place) as place
	into source
	from public.con_editions as edition
	join public.events as event on event.id = edition.event_id
	join public.conventions as convention on convention.id = edition.convention_id
	where edition.event_id = source_edition;

	if not found then
		raise exception 'create_convention_edition: no such edition of a convention' using errcode = 'no_data_found';
	end if;

	select array_agg(opens_at order by day), array_agg(closes_at order by day)
	into opening_times, closing_times
	from public.con_edition_days
	where event_id = source.event_id;

	if opening_times is null then
		raise exception 'create_convention_edition: the source edition has no days' using errcode = 'check_violation';
	end if;

	-- The opening hours are Dutch time; at time zone turns them into a moment, summer or winter time alike.
	insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
	values (
		edition_slug,
		'con',
		'concept',
		edition_name,
		(first_day + opening_times[1]) at time zone 'Europe/Amsterdam',
		(last_day + closing_times[least(day_count, cardinality(closing_times))]) at time zone 'Europe/Amsterdam',
		source.place
	)
	returning id into new_event;

	-- The trigger create_con_edition made the edition's row with the standard values.
	update public.con_editions
	set convention_id = source.convention_id,
		stand = source.stand,
		staff_entrance = source.staff_entrance,
		needs_con_ticket = source.needs_con_ticket,
		ticket_url = source.ticket_url,
		block_minutes = source.block_minutes,
		min_per_block = source.min_per_block,
		max_per_block = source.max_per_block
	where event_id = new_event;

	for day_number in 1 .. day_count loop
		insert into public.con_edition_days (event_id, day, opens_at, closes_at)
		values (
			new_event,
			first_day + day_number - 1,
			opening_times[least(day_number, cardinality(opening_times))],
			closing_times[least(day_number, cardinality(closing_times))]
		)
		returning id into new_day;

		perform public.generate_blocks(new_day);
	end loop;

	return new_event;
end;
$$;

revoke all on function public.create_convention_edition(bigint, text, text, date, date)
from public, anon, authenticated, service_role;
grant execute on function public.create_convention_edition(bigint, text, text, date, date) to authenticated;
