-- A published con is changed in the same steps it was made in, where taking out a day or choosing who fills the roster
-- is one press. Both used to reach further than the press shows: a day went with everyone who stood in its blocks and
-- every card that was scanned on it, and another way to fill the roster hid it from the staff that had chosen. The
-- database now refuses both while there is something to lose; the event team empties the blocks first.
--
-- - private.keep_con_day_in_use(): refuses to remove a day of a con on which people stand or cards were scanned. A con
--   that is deleted as a whole takes its days with it.
-- - private.keep_roster_way_in_use(): refuses to change who fills the roster once someone stands in a block.
--
-- Both lock the con first, as taking a block does, so someone who takes one at the same moment is seen.

create function private.keep_con_day_in_use()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.keep_con_day_in_use() from public, anon, authenticated, service_role;

create trigger keep_con_day_in_use
	before delete on public.con_edition_days
	for each row execute function private.keep_con_day_in_use();

create function private.keep_roster_way_in_use()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.keep_roster_way_in_use() from public, anon, authenticated, service_role;

create trigger keep_roster_way_in_use
	before update of team_fills_roster on public.con_editions
	for each row
	when (old.team_fills_roster is distinct from new.team_fills_roster)
	execute function private.keep_roster_way_in_use();
