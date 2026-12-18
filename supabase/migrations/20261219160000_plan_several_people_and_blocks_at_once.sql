-- The event team plans several people in a block at once, and someone on the staff asks out of several blocks at once,
-- also over more than one day. The event team can answer a request with a line of its own, and whoever asked can take the
-- request back.
--
-- - public.assign_to_block(): takes a list of staff, checks the most per block for all of them together, and refuses who
--   said they cannot come that day. While the roster is being dealt out it tells nobody, also not through staff_days,
--   which the whole staff reads.
-- - public.request_withdrawal(): makes one request for every stretch of blocks, with one notification for all of them.
--   Until now blocks of one day that did not follow each other were taken as one stretch, with the blocks between them.
-- - roster_withdrawals.answer, public.decide_withdrawal(): the event team's line, in the notification too.
-- - Policies: who asked removes their own request, open ("Vraag intrekken") or answered and read ("Oké, ik blijf"); and
--   the event team takes someone out of a block while the roster is not sent yet.

drop function public.assign_to_block(bigint, bigint);

create function public.assign_to_block(target_block bigint, target_staff bigint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.assign_to_block(bigint, bigint[]) from public, anon, authenticated, service_role;
grant execute on function public.assign_to_block(bigint, bigint[]) to authenticated;

alter table public.roster_withdrawals
	add column answer text check (char_length(answer) between 1 and 300);

drop function public.request_withdrawal(bigint[], text);

create function public.request_withdrawal(chosen_blocks bigint[], reason text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.request_withdrawal(bigint[], text) from public, anon, authenticated, service_role;
grant execute on function public.request_withdrawal(bigint[], text) to authenticated;

drop function public.decide_withdrawal(bigint, boolean);

create function public.decide_withdrawal(target_withdrawal bigint, remove boolean, answer text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	request public.roster_withdrawals;
	own_staff public.staff;
	event_name text;
	answer_text text := nullif(trim(decide_withdrawal.answer), '');
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'decide_withdrawal: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into request from public.roster_withdrawals where id = target_withdrawal for update;

	if request.id is null or request.status <> 'open' then
		raise exception 'decide_withdrawal: no open request' using errcode = 'no_data_found';
	end if;

	select * into own_staff from public.staff where id = request.staff_id;
	select name into event_name from public.events where id = own_staff.event_id;
	perform 1 from public.events where id = own_staff.event_id for update;

	if remove then
		delete from public.roster_entries as entry
		using public.blocks as block
		where block.id = entry.block_id
			and entry.staff_id = request.staff_id
			and block.starts_at >= request.starts_at
			and block.ends_at <= request.ends_at
			and block.starts_at > now();
	end if;

	update public.roster_withdrawals
	set status = case when remove then 'removed' else 'kept' end::public.withdrawal_status,
		answer = answer_text,
		decided_at = now(),
		decided_by = private.current_member_id()
	where id = target_withdrawal;

	if own_staff.member_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			own_staff.member_id,
			'events',
			case when remove then 'Je staat er niet meer in' else 'Je blijft ingedeeld' end,
			private.dutch_time_span(request.starts_at, request.ends_at) || ' · ' || event_name || coalesce(' · “' || answer_text || '”', ''),
			private.my_blocks_url(own_staff.event_id)
		);
	end if;
end;
$$;

revoke all on function public.decide_withdrawal(bigint, boolean, text) from public, anon, authenticated, service_role;
grant execute on function public.decide_withdrawal(bigint, boolean, text) to authenticated;

grant delete on public.roster_withdrawals to authenticated;
grant delete on public.roster_entries to authenticated;

create policy "Who asked removes their own request" on public.roster_withdrawals
	for delete to authenticated
	using (
		exists (
			select 1 from public.staff
			where staff.id = roster_withdrawals.staff_id and staff.member_id = (select private.current_member_id())
		)
	);

create policy "The event team takes someone out while it deals out the roster" on public.roster_entries
	for delete to authenticated
	using (
		(select private.access_level('events')) = 'edit'
		and exists (
			select 1 from public.staff
			where staff.id = roster_entries.staff_id and private.is_roster_hidden(staff.event_id)
		)
	);
