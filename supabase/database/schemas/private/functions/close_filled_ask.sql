-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.close_filled_ask()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	open_ask_id bigint;
	block public.blocks;
	con_event_id bigint;
	con_name text;
	least_per_block integer;
	new_name text;
begin
	select id into open_ask_id from public.shift_asks where block_id = new.block_id and filled_at is null;

	if open_ask_id is null then
		return null;
	end if;

	select * into block from public.blocks where id = new.block_id;
	select edition.min_per_block, event.id, event.name into least_per_block, con_event_id, con_name
	from public.con_edition_days as con_day
	join public.con_editions as edition on edition.event_id = con_day.event_id
	join public.events as event on event.id = con_day.event_id
	where con_day.id = block.day_id;

	if (select count(*) from public.roster_entries where block_id = new.block_id) < least_per_block then
		return null;
	end if;

	update public.shift_asks set filled_by = new.staff_id, filled_at = now() where id = open_ask_id;

	-- A roster that is dealt out again tells nobody who stands where.
	if private.is_roster_hidden(con_event_id) then
		return null;
	end if;

	select split_part(coalesce(member.display_name, member.discord_name, staff.name), ' ', 1) into new_name
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.id = new.staff_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Al geregeld: ' || new_name || ' staat er ' || private.format_clock_time(block.starts_at) || ' – ' || private.format_clock_time(block.ends_at),
		'Je hoeft niets te doen. · ' || con_name,
		'/dashboard/'
	from public.shift_ask_answers as answer
	join public.staff on staff.id = answer.staff_id
	where answer.ask_id = open_ask_id
		and answer.can_help is null
		and staff.member_id is not null
		-- Who was planned in meanwhile stands there too, so for them it is not arranged without them.
		and not exists (select 1 from public.roster_entries as entry where entry.block_id = new.block_id and entry.staff_id = answer.staff_id);

	return null;
end;
$function$;