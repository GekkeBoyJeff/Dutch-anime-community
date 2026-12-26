-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.assign_to_block (
  target_block bigint,
  target_staff bigint[]
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	block public.blocks;
	con_event_id bigint;
	event_name text;
	most_per_block integer;
	new_staff bigint[];
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'assign_to_block: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select event_id into con_event_id from public.con_edition_days where id = block.day_id;

	if con_event_id is null
		or coalesce(cardinality(target_staff), 0) = 0
		or exists (
			select 1 from unnest(target_staff) as picked (staff_id)
			where not exists (select 1 from public.staff where staff.id = picked.staff_id and staff.event_id = con_event_id)
		)
	then
		raise exception 'assign_to_block: no such block or staff on this con' using errcode = 'no_data_found';
	end if;

	select name into event_name from public.events where id = con_event_id for update;
	select max_per_block into most_per_block from public.con_editions where event_id = con_event_id;

	if block.starts_at <= now() then
		raise exception 'assign_to_block: the block has started' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from public.staff_days
		where day_id = block.day_id and staff_id = any (target_staff) and not can_come
	) then
		raise exception 'assign_to_block: someone cannot come that day' using errcode = 'check_violation';
	end if;

	select coalesce(array_agg(distinct picked.staff_id), '{}') into new_staff
	from unnest(target_staff) as picked (staff_id)
	where not exists (
		select 1 from public.roster_entries as entry
		where entry.block_id = target_block and entry.staff_id = picked.staff_id
	);

	if (select count(*) from public.roster_entries where block_id = target_block) + cardinality(new_staff) > most_per_block then
		raise exception 'assign_to_block: the block is full' using errcode = 'check_violation';
	end if;

	insert into public.roster_entries (block_id, staff_id)
	select target_block, picked.staff_id from unnest(new_staff) as picked (staff_id);

	-- Nothing more while the roster is dealt out: the staff reads staff_days, and a day here would tell who is planned.
	if private.is_roster_hidden(con_event_id) then
		return;
	end if;

	insert into public.staff_days (staff_id, day_id, can_come)
	select picked.staff_id, block.day_id, true from unnest(new_staff) as picked (staff_id)
	on conflict (staff_id, day_id) do nothing;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events', 'Je bent ingepland',
		private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event_name,
		private.my_blocks_url(con_event_id)
	from public.staff
	where staff.id = any (new_staff) and staff.member_id is not null;
end;
$function$;

GRANT ALL ON FUNCTION public.assign_to_block(bigint, bigint[]) TO authenticated;