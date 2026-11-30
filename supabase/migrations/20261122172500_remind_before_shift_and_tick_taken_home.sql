-- Two things for the con day on Start. A push 30 minutes before your shift at the stand ("Over 30 minuten aan de
-- stand"), beside the reminder the day before an event (send_event_reminders). And "Mee naar huis" at the end of your
-- day: you tick the things you brought once they are back in your bag, apart from "Meenemen" (is_packed), which is
-- about bringing them.


-- ---------------------------------------------------------------------------------------------------
-- 1. Mee naar huis
-- ---------------------------------------------------------------------------------------------------

-- Whether the thing is back in the bag of who brought it, ticked on Start once their day at the stand is done. The
-- update policy "Who brings a thing ticks it" already limits a tick to who brings the thing; this grant only lets that
-- policy reach the new column.
alter table public.packing_list add column is_taken_home boolean not null default false;

grant update (is_taken_home) on public.packing_list to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The push before a shift
-- ---------------------------------------------------------------------------------------------------

-- Tells everyone on the staff of a published con that their shift starts soon: "Over 30 minuten aan de stand", with
-- the con, the times of the whole shift and who stands there with them ("Dutch Comic Con winter · 10:00 – 14:00 met
-- Mika en Sem"). A shift is a stretch of blocks that follow each other, so two blocks in a row give one push. pg_cron
-- calls this every 5 minutes; a shift starting within the next 30 minutes that had no push yet gets one now, so a
-- late run or someone planned in at the last moment still hears it, with the minutes that are really left. A member's
-- next shift starts at least two blocks (two hours) later, so a push of the last 30 minutes before this shift's start
-- can only be this shift's own.
create function private.send_shift_reminders()
returns void
language sql
security definer
set search_path = ''
as $$
	with own_blocks as (
		select staff.id as staff_id, staff.member_id, staff.event_id, block.id as block_id, block.starts_at, block.ends_at
		from public.roster_entries as entry
		join public.staff on staff.id = entry.staff_id
		join public.blocks as block on block.id = entry.block_id
		where staff.member_id is not null
	),
	shift_starts as (
		select own.*
		from own_blocks as own
		where own.starts_at > now()
			and own.starts_at <= now() + interval '30 minutes'
			and not exists (
				select 1 from own_blocks as before
				where before.staff_id = own.staff_id and before.ends_at = own.starts_at
			)
	)
	insert into public.notifications (member_id, kind, title, body, href)
	select
		shift.member_id,
		'reminders',
		'Over ' || ceil(extract(epoch from shift.starts_at - now()) / 60)::integer || ' minuten aan de stand',
		event.name || ' · '
			|| to_char(shift.starts_at at time zone 'Europe/Amsterdam', 'HH24:MI') || ' – '
			|| to_char(shift_end.ends_at at time zone 'Europe/Amsterdam', 'HH24:MI')
			|| coalesce(' met ' || others.names, ''),
		'/dashboard/'
	from shift_starts as shift
	join public.events as event on event.id = shift.event_id and event.status = 'published'
	-- The end of the shift: the first of the member's blocks from its start on that no own block follows straight after.
	cross join lateral (
		select min(own.ends_at) as ends_at
		from own_blocks as own
		where own.staff_id = shift.staff_id
			and own.starts_at >= shift.starts_at
			and not exists (
				select 1 from own_blocks as after
				where after.staff_id = own.staff_id and after.starts_at = own.ends_at
			)
	) as shift_end
	-- The first names of the others in the first block, in the order they joined, as Dutch writes a list ("Mika, Sem en
	-- Eva"); null when nobody else stands there.
	cross join lateral (
		select case
			when count(*) = 0 then null
			when count(*) = 1 then min(person.first_name)
			else array_to_string((array_agg(person.first_name order by entry.created_at))[1:count(*)::integer - 1], ', ')
				|| ' en ' || (array_agg(person.first_name order by entry.created_at))[count(*)::integer]
		end as names
		from public.roster_entries as entry
		join public.staff as other on other.id = entry.staff_id
		left join public.members as member on member.id = other.member_id
		cross join lateral (
			select split_part(coalesce(member.display_name, member.discord_name, other.name, 'Iemand'), ' ', 1) as first_name
		) as person
		where entry.block_id = shift.block_id and entry.staff_id <> shift.staff_id
	) as others
	where not exists (
		select 1
		from public.notifications as sent
		where sent.member_id = shift.member_id
			and sent.kind = 'reminders'
			and sent.title like 'Over % minuten aan de stand'
			and sent.created_at >= shift.starts_at - interval '30 minutes'
	);
$$;

revoke all on function private.send_shift_reminders() from public, anon, authenticated, service_role;

-- Every 5 minutes.
select cron.schedule('shift-reminders', '*/5 * * * *', 'select private.send_shift_reminders()');
