-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.ask_staff (
  target_block bigint,
  target_staff bigint[]
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	block public.blocks;
	event public.events;
	most_per_block integer;
	open_ask_id bigint;
	new_staff bigint[];
	day_word text;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'ask_staff: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select con.* into event
	from public.con_edition_days as con_day join public.events as con on con.id = con_day.event_id
	where con_day.id = block.day_id
	for update of con;

	if event.id is null or event.status <> 'published' or private.is_roster_hidden(event.id) then
		raise exception 'ask_staff: there is no roster to ask about' using errcode = 'check_violation';
	end if;

	if block.starts_at <= now() then
		raise exception 'ask_staff: the block has started' using errcode = 'check_violation';
	end if;

	select max_per_block into most_per_block from public.con_editions where event_id = event.id;

	if (select count(*) from public.roster_entries where block_id = target_block) >= most_per_block then
		raise exception 'ask_staff: the block is full' using errcode = 'check_violation';
	end if;

	select id into open_ask_id from public.shift_asks where block_id = target_block and filled_at is null;

	-- Only who can answer in the dashboard, can come that day, does not stand there yet and was not asked before.
	select coalesce(array_agg(staff.id), '{}') into new_staff
	from public.staff
	where staff.event_id = event.id
		and staff.id = any (target_staff)
		and staff.member_id is not null
		and not exists (select 1 from public.staff_days where staff_id = staff.id and day_id = block.day_id and not can_come)
		and not exists (select 1 from public.roster_entries where staff_id = staff.id and block_id = target_block)
		and not exists (select 1 from public.shift_ask_answers where staff_id = staff.id and ask_id = open_ask_id);

	if cardinality(new_staff) = 0 then
		raise exception 'ask_staff: nobody to ask' using errcode = 'no_data_found';
	end if;

	if open_ask_id is null then
		insert into public.shift_asks (block_id, asked_by, asked_count)
		values (target_block, private.current_member_id(), cardinality(new_staff))
		returning id into open_ask_id;
	else
		update public.shift_asks set asked_count = asked_count + cardinality(new_staff) where id = open_ask_id;
	end if;

	insert into public.shift_ask_answers (ask_id, staff_id)
	select open_ask_id, asked.staff_id from unnest(new_staff) as asked (staff_id);

	day_word := case
		when (block.starts_at at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date then 'vandaag'
		else split_part(private.dutch_time_span(block.starts_at, block.ends_at), ' ', 1)
	end;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Kun je ' || day_word || ' ' || private.describe_shift_change(staff.id, target_block) || '?',
		event.name || ' · Wie het eerst ja zegt, staat erin.',
		'/dashboard/'
	from public.staff
	where staff.id = any (new_staff);

	return cardinality(new_staff);
end;
$function$;

GRANT ALL ON FUNCTION public.ask_staff(bigint, bigint[]) TO authenticated;