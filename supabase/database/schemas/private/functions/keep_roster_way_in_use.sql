-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.keep_roster_way_in_use()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform 1 from public.events where id = new.event_id for update;

	if exists (
		select 1
		from public.roster_entries as entry
		join public.blocks as block on block.id = entry.block_id
		join public.con_edition_days as con_day on con_day.id = block.day_id
		where con_day.event_id = new.event_id
	) then
		raise exception 'con_editions: people stand in the roster' using errcode = 'check_violation';
	end if;

	return new;
end;
$function$;