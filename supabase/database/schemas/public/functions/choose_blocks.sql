-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.choose_blocks (
  target_day    bigint,
  can_come      boolean,
  chosen_blocks bigint[]
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	day public.con_edition_days;
	edition public.con_editions;
	own_staff_id bigint;
	phase text;
	block public.blocks;
	taken integer;
	is_chosen boolean;
	is_in boolean;
begin
	select * into day from public.con_edition_days where id = target_day;

	if day.id is null then
		raise exception 'choose_blocks: no such day' using errcode = 'no_data_found';
	end if;

	select staff.id into own_staff_id
	from public.staff
	where staff.event_id = day.event_id and staff.member_id = private.current_member_id();

	if own_staff_id is null then
		raise exception 'choose_blocks: you are not on this con''s staff' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = day.event_id for update;
	select * into edition from public.con_editions where event_id = day.event_id;
	phase := public.roster_phase(day.event_id);

	if phase in ('passing', 'dealing') then
		raise exception 'choose_blocks: the event team deals out this roster' using errcode = 'check_violation';
	end if;

	for block in select * from public.blocks where day_id = target_day order by starts_at loop
		is_chosen := can_come and block.id = any (coalesce(chosen_blocks, '{}'));
		is_in := exists (select 1 from public.roster_entries where block_id = block.id and staff_id = own_staff_id);

		continue when is_chosen = is_in;

		if block.starts_at <= now() then
			raise exception 'choose_blocks: the block has started' using errcode = 'check_violation';
		end if;

		if is_in then
			if phase <> 'open' then
				raise exception 'choose_blocks: the roster is fixed; ask the event team' using errcode = 'check_violation';
			end if;

			delete from public.roster_entries where block_id = block.id and staff_id = own_staff_id;
			continue;
		end if;

		select count(*) into taken from public.roster_entries where block_id = block.id;

		if phase = 'open' and taken >= edition.max_per_block then
			raise exception 'choose_blocks: the block is full' using errcode = 'check_violation';
		end if;

		if phase <> 'open' and taken >= edition.min_per_block then
			raise exception 'choose_blocks: the roster is fixed; only a gap can be filled' using errcode = 'check_violation';
		end if;

		insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff_id);
	end loop;

	insert into public.staff_days (staff_id, day_id, can_come)
	values (own_staff_id, target_day, choose_blocks.can_come)
	on conflict (staff_id, day_id) do update
	-- A part of the day, passed on while the event team filled this roster, goes with a no.
	set can_come = excluded.can_come,
		available_from = case when excluded.can_come then staff_days.available_from end,
		available_until = case when excluded.can_come then staff_days.available_until end;
end;
$function$;

GRANT ALL ON FUNCTION public.choose_blocks(bigint, boolean, bigint[]) TO authenticated;