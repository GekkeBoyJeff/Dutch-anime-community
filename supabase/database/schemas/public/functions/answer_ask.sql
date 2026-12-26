-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.answer_ask (
  target_ask bigint,
  can_help   boolean
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_staff public.staff;
	ask public.shift_asks;
	block public.blocks;
	event public.events;
	most_per_block integer;
	own_name text;
	change text;
begin
	select staff.* into own_staff
	from public.shift_ask_answers as answer
	join public.staff on staff.id = answer.staff_id and staff.member_id = private.current_member_id()
	where answer.ask_id = target_ask;

	if own_staff.id is null then
		raise exception 'answer_ask: nobody asked you this' using errcode = 'insufficient_privilege';
	end if;

	if private.is_roster_hidden(own_staff.event_id) then
		raise exception 'answer_ask: there is no roster to join' using errcode = 'check_violation';
	end if;

	select * into event from public.events where id = own_staff.event_id for update;
	select * into ask from public.shift_asks where id = target_ask;
	select * into block from public.blocks where id = ask.block_id;

	-- The place is filled: there is nothing left to say yes or no to. The event team may have put them there meanwhile.
	if ask.filled_at is not null then
		return exists (select 1 from public.roster_entries as entry where entry.block_id = ask.block_id and entry.staff_id = own_staff.id);
	end if;

	if block.starts_at <= now() then
		raise exception 'answer_ask: the block has started' using errcode = 'check_violation';
	end if;

	update public.shift_ask_answers as answer
	set can_help = answer_ask.can_help, answered_at = now()
	where answer.ask_id = target_ask and answer.staff_id = own_staff.id;

	select split_part(coalesce(display_name, discord_name), ' ', 1) into own_name from public.members where id = own_staff.member_id;

	if not can_help then
		if ask.asked_by is not null and not exists (
			select 1 from public.shift_ask_answers as answer
			where answer.ask_id = target_ask and answer.can_help is distinct from false
		) then
			insert into public.notifications (member_id, kind, title, body, href)
			values (ask.asked_by, 'events', 'Niemand die je vroeg kan', private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event.name,
				'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster');
		end if;

		return false;
	end if;

	select max_per_block into most_per_block from public.con_editions where event_id = event.id;

	if (select count(*) from public.roster_entries where block_id = block.id) >= most_per_block then
		raise exception 'answer_ask: the block is full' using errcode = 'check_violation';
	end if;

	change := private.describe_shift_change(own_staff.id, block.id);

	-- close_filled_ask() closes the ask and tells the others.
	insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff.id) on conflict do nothing;
	insert into public.staff_days (staff_id, day_id, can_come) values (own_staff.id, block.day_id, true)
	on conflict (staff_id, day_id) do update set can_come = true;

	if ask.asked_by is not null and ask.asked_by <> own_staff.member_id then
		insert into public.notifications (member_id, kind, title, body, href)
		values (ask.asked_by, 'events', own_name || ' kan ' || change, private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster');
	end if;

	return true;
end;
$function$;

GRANT ALL ON FUNCTION public.answer_ask(bigint, boolean) TO authenticated;