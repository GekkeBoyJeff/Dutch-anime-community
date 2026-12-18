-- A con is made and changed in seven steps and saved with one press: its settings, its days with their blocks, its
-- staff, its programme, its packing list, its address and the event itself. The dashboard saved those one after the
-- other, so a refusal halfway (people stand in the blocks of a day) left half of it behind: new opening hours without
-- new blocks, or another date that everyone who signed up had already heard of. Now it is one function, which saves all
-- of it or nothing.
--
-- - public.save_con(target_event, from_status, changes): saves what changed in a con. It runs as whoever calls it, so
--   the policies of each table decide who may. `from_status` is the status the con had when the steps opened: when a
--   colleague published it meanwhile, nothing is saved. `changes` holds only what differs from what was there, so what
--   a colleague changed meanwhile stays:
--   - event, settings: the columns that changed, by name, of events and con_editions
--   - address: the exact address, or null to take it away; left out when it stays
--   - days: the days that are new or have other hours (day, opens_at, closes_at); removed_days: the dates that go
--   - added_staff (member_id or name); removed_staff: ids
--   - added_parts, changed_parts (with their id): parts of the programme; removed_parts: ids
--   - packing: what last time's staff brought (name, member_id or person), for a list that is still empty

create function public.save_con(target_event bigint, from_status public.event_status, changes jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
	event public.events;
	edition public.con_editions;
	is_new_length boolean;
begin
	-- Whoever may not change events finds no row to lock.
	select * into event from public.events where id = target_event and kind = 'con' for update;

	if event.id is null then
		raise exception 'save_con: no such con' using errcode = 'no_data_found';
	end if;

	if event.status <> from_status then
		raise exception 'save_con: someone published this con meanwhile' using errcode = 'check_violation';
	end if;

	select * into edition from public.con_editions where event_id = target_event;

	is_new_length := edition.block_minutes <> coalesce((changes -> 'settings' ->> 'block_minutes')::integer, edition.block_minutes);
	edition := jsonb_populate_record(edition, changes -> 'settings');

	update public.con_editions
	set convention_id = edition.convention_id,
		block_minutes = edition.block_minutes,
		min_per_block = edition.min_per_block,
		max_per_block = edition.max_per_block,
		signup_closes_at = edition.signup_closes_at,
		setup_at = edition.setup_at,
		staff_entrance = edition.staff_entrance,
		stand = edition.stand,
		needs_con_ticket = edition.needs_con_ticket,
		ticket_url = edition.ticket_url,
		team_fills_roster = edition.team_fills_roster
	where event_id = target_event;

	insert into public.con_edition_days (event_id, day, opens_at, closes_at)
	select target_event, passed.day, passed.opens_at, passed.closes_at
	from jsonb_to_recordset(changes -> 'days') as passed (day date, opens_at time, closes_at time)
	on conflict (event_id, day) do update set opens_at = excluded.opens_at, closes_at = excluded.closes_at;

	delete from public.staff
	where event_id = target_event and id in (select value::bigint from jsonb_array_elements_text(changes -> 'removed_staff'));

	insert into public.staff (event_id, member_id, name)
	select target_event, person.member_id, person.name
	from jsonb_to_recordset(changes -> 'added_staff') as person (member_id bigint, name text)
	on conflict (event_id, member_id) do nothing;

	-- The programme before the days that go: a part that moved to another day keeps its row, and only what is left on a
	-- day goes with it.
	delete from public.programme_items
	where event_id = target_event and id in (select value::bigint from jsonb_array_elements_text(changes -> 'removed_parts'));

	update public.programme_items as item
	set day = part.day,
		starts_at = part.starts_at,
		duration_minutes = part.duration_minutes,
		title = part.title,
		note = part.note,
		is_staff_only = part.is_staff_only,
		host_member_id = part.host_member_id
	from jsonb_to_recordset(changes -> 'changed_parts') as part (
		id bigint, day date, starts_at time, duration_minutes integer, title text, note text, is_staff_only boolean, host_member_id bigint
	)
	where item.id = part.id and item.event_id = target_event;

	insert into public.programme_items (event_id, day, starts_at, duration_minutes, title, note, is_staff_only, host_member_id)
	select target_event, part.day, part.starts_at, part.duration_minutes, part.title, part.note, part.is_staff_only, part.host_member_id
	from jsonb_to_recordset(changes -> 'added_parts') as part (
		day date, starts_at time, duration_minutes integer, title text, note text, is_staff_only boolean, host_member_id bigint
	);

	-- Refused for a day on which people stand or cards were scanned (keep_con_day_in_use).
	delete from public.con_edition_days
	where event_id = target_event and day in (select value::date from jsonb_array_elements_text(changes -> 'removed_days'));

	-- The blocks of the days that are new or have other hours, or of every day when a block takes longer or shorter.
	-- Refused for a day on which people stand.
	perform public.generate_blocks(con_day.id)
	from public.con_edition_days as con_day
	where con_day.event_id = target_event and (
		is_new_length
		or con_day.day in (select passed.day from jsonb_to_recordset(changes -> 'days') as passed (day date))
	);

	insert into public.packing_list (event_id, name, staff_id)
	select target_event, thing.name, staff.id
	from jsonb_to_recordset(changes -> 'packing') as thing (name text, member_id bigint, person text)
	join public.staff on staff.event_id = target_event
		and (staff.member_id = thing.member_id or (thing.member_id is null and staff.name = thing.person))
	where not exists (select 1 from public.packing_list where event_id = target_event);

	if jsonb_typeof(changes -> 'address') = 'null' then
		delete from public.event_addresses where event_id = target_event;
	elsif changes ? 'address' then
		insert into public.event_addresses (event_id, address)
		values (target_event, changes ->> 'address')
		on conflict (event_id) do update set address = excluded.address;
	end if;

	-- The event last: it tells whoever signed up of another date or place, and the staff of a con that goes out.
	event := jsonb_populate_record(event, changes -> 'event');

	update public.events
	set status = event.status,
		photo_path = event.photo_path,
		name = event.name,
		short_description = event.short_description,
		description = event.description,
		starts_at = event.starts_at,
		ends_at = event.ends_at,
		place = event.place,
		bring_along = event.bring_along,
		age_note = event.age_note
	where id = target_event;
end;
$$;

revoke all on function public.save_con(bigint, public.event_status, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.save_con(bigint, public.event_status, jsonb) to authenticated;
