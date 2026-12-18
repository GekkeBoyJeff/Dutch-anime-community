-- The notifications the database writes give a time of day the way the dashboard writes it: "9:40", without a leading
-- zero, instead of "09:40". One function writes it, private.format_clock_time(), for the reminder of an event ("Om
-- 9:30 · Jaarbeurs Utrecht"), the push before a shift ("Con vandaag · 9:30 – 13:30 met Mika en Sem") and the times in
-- the notifications about a con's roster ("zaterdag 9:00 – 11:00").


-- ---------------------------------------------------------------------------------------------------
-- 1. The time of day
-- ---------------------------------------------------------------------------------------------------

-- "9:40": a moment as a time of day in Dutch time, the hour without a leading zero. FM leaves the zero off the hour
-- only; the minutes keep two digits.
create function private.format_clock_time(moment timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
	select to_char(moment at time zone 'Europe/Amsterdam', 'FMHH24:MI');
$$;

revoke all on function private.format_clock_time(timestamptz) from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. The notifications that give a time
-- ---------------------------------------------------------------------------------------------------

-- As in migration create_conventions, with the times through format_clock_time(): "zaterdag 9:00 – 11:00".
create or replace function private.dutch_time_span(starts_at timestamptz, ends_at timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
	select (array['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'])[
			extract(dow from starts_at at time zone 'Europe/Amsterdam')::integer + 1
		]
		|| ' ' || private.format_clock_time(starts_at)
		|| ' – ' || private.format_clock_time(ends_at);
$$;

-- As in migration link_notifications_to_events, with the time through format_clock_time(): "Om 9:30 · Jaarbeurs
-- Utrecht".
create or replace function private.send_event_reminders()
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select
		signup.member_id,
		'reminders',
		'Morgen: ' || event.name,
		'Om ' || private.format_clock_time(event.starts_at) || coalesce(' · ' || event.place, ''),
		private.event_page_url(event.id),
		event.id
	from public.events as event
	join public.signups as signup on signup.event_id = event.id and signup.status = 'signed_up'
	cross join lateral (select ((now() at time zone 'Europe/Amsterdam')::date + 1) as day) as tomorrow
	where event.status = 'published'
		and (
			(event.starts_at at time zone 'Europe/Amsterdam')::date = tomorrow.day
			or (
				event.is_weekly
				and (event.starts_at at time zone 'Europe/Amsterdam')::date < tomorrow.day
				and extract(isodow from event.starts_at at time zone 'Europe/Amsterdam') = extract(isodow from tomorrow.day)
			)
		);
$$;

-- As in migration remind_before_shift_and_tick_taken_home, with the times through format_clock_time().
create or replace function private.send_shift_reminders()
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
$$;
