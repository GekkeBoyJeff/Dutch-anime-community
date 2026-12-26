-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.request_withdrawal (
  chosen_blocks bigint[],
  reason        text     DEFAULT NULL::text
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_staff public.staff;
	event public.events;
	made integer;
begin
	-- The viewer on the staff of the con the first block is of; every block then has to be theirs on that con.
	select staff.* into own_staff
	from public.blocks as block
	join public.con_edition_days as con_day on con_day.id = block.day_id
	join public.staff on staff.event_id = con_day.event_id and staff.member_id = private.current_member_id()
	where block.id = chosen_blocks[1];

	if own_staff.id is null then
		raise exception 'request_withdrawal: pick your own blocks of one con' using errcode = 'check_violation';
	end if;

	select * into event from public.events where id = own_staff.event_id;

	-- Before looking at the blocks: while the roster is dealt out, another answer for a block of their own would tell
	-- them where they stand.
	if public.roster_phase(event.id) not in ('fixed', 'on_the_day') then
		raise exception 'request_withdrawal: the roster is not fixed yet' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from unnest(chosen_blocks) as chosen (block_id)
		where not exists (
			select 1 from public.roster_entries as entry
			where entry.block_id = chosen.block_id and entry.staff_id = own_staff.id
		)
	) then
		raise exception 'request_withdrawal: pick your own blocks of one con' using errcode = 'check_violation';
	end if;

	if exists (select 1 from public.blocks as block where block.id = any (chosen_blocks) and block.starts_at <= now()) then
		raise exception 'request_withdrawal: the block has started' using errcode = 'check_violation';
	end if;

	if exists (
		select 1
		from private.block_stretches(chosen_blocks) as stretch
		join public.roster_withdrawals as asked on asked.staff_id = own_staff.id
			and asked.status = 'open'
			and asked.starts_at < stretch.ends_at
			and asked.ends_at > stretch.starts_at
	) then
		raise exception 'request_withdrawal: you asked out of this block already' using errcode = 'check_violation';
	end if;

	insert into public.roster_withdrawals (staff_id, starts_at, ends_at, reason)
	select own_staff.id, stretch.starts_at, stretch.ends_at, nullif(trim(request_withdrawal.reason), '')
	from private.block_stretches(chosen_blocks) as stretch;

	get diagnostics made = row_count;

	if event.created_by is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		select event.created_by, 'events', coalesce(member.display_name, member.discord_name) || ' kan toch niet',
			private.format_block_stretches(chosen_blocks) || ' · ' || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster'
		from public.members as member
		where member.id = own_staff.member_id;
	end if;

	return made;
end;
$function$;

GRANT ALL ON FUNCTION public.request_withdrawal(bigint[], text) TO authenticated;