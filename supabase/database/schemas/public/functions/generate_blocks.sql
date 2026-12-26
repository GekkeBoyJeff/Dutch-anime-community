-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.generate_blocks (
  target_day bigint
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	day public.con_edition_days;
	minutes integer;
	block_start timestamptz;
	block_end timestamptz;
	day_end timestamptz;
	made integer := 0;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'generate_blocks: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into day from public.con_edition_days where id = target_day;

	if day.id is null then
		raise exception 'generate_blocks: no such day' using errcode = 'no_data_found';
	end if;

	perform 1 from public.events where id = day.event_id for update;

	if exists (
		select 1 from public.roster_entries as entry join public.blocks as block on block.id = entry.block_id
		where block.day_id = target_day
	) then
		raise exception 'generate_blocks: people stand in this day''s blocks' using errcode = 'check_violation';
	end if;

	select block_minutes into minutes from public.con_editions where event_id = day.event_id;

	delete from public.blocks where day_id = target_day;

	-- The opening hours are Dutch time; at time zone turns them into a moment, summer or winter time alike.
	block_start := (day.day + day.opens_at) at time zone 'Europe/Amsterdam';
	day_end := private.con_day_closes_at(day);

	while block_start < day_end loop
		block_end := least(block_start + make_interval(mins => minutes), day_end);
		insert into public.blocks (day_id, starts_at, ends_at) values (target_day, block_start, block_end);
		made := made + 1;
		block_start := block_end;
	end loop;

	return made;
end;
$function$;

GRANT ALL ON FUNCTION public.generate_blocks(bigint) TO authenticated;