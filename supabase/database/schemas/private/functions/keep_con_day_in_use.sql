-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.keep_con_day_in_use()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform 1 from public.events where id = old.event_id for update;

	-- The con itself is being deleted, so its days go too.
	if not found then
		return old;
	end if;

	if exists (select 1 from public.scans where day_id = old.id) then
		raise exception 'con_edition_days: cards were scanned on this day' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from public.roster_entries as entry join public.blocks as block on block.id = entry.block_id
		where block.day_id = old.id
	) then
		raise exception 'con_edition_days: people stand in this day''s blocks' using errcode = 'check_violation';
	end if;

	return old;
end;
$function$;