-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.send_shift_reminders()
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	with own_blocks as (
		select staff.id as staff_id, staff.member_id, staff.event_id, block.id as block_id, block.starts_at, block.ends_at
		from public.roster_entries as entry
		join public.staff on staff.id = entry.staff_id
		join public.blocks as block on block.id = entry.block_id
		where staff.member_id is not null
			and not private.is_roster_hidden(staff.event_id)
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
			|| private.format_clock_time(shift.starts_at) || ' – '
			|| private.format_clock_time(shift_end.ends_at)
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
$function$;