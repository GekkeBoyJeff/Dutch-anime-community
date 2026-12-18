-- On a con day the event team gives a part of the programme another time, such as a quiz that starts half an hour later.
-- Who it is about then hears it at once: its host, and whoever stands at the stand by then. The site is built again, so
-- its programme follows within a few minutes.
--
-- - private.tell_moved_part(): runs when the day, the time or the length of a part changes. Before the con nobody is
--   told: the programme still changes every week then.

create function private.tell_moved_part()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	-- The day of the con that is on: until six in the morning still the day before.
	today date := ((now() at time zone 'Europe/Amsterdam') - interval '6 hours')::date;
	new_day date;
	new_start timestamptz;
	new_end timestamptz;
	old_start timestamptz;
	moved_title text;
begin
	select * into event from public.events where id = new.event_id and kind = 'con' and status = 'published';

	if event.id is null
		or not exists (select 1 from public.con_edition_days where event_id = event.id and day = today)
		or (new.day is distinct from today and old.day is distinct from today and new.day is not null)
	then
		return null;
	end if;

	-- A time before six in the morning is in the night after its day.
	new_day := coalesce(new.day, today);
	new_start := (new_day + new.starts_at + case when new.starts_at < time '06:00' then interval '1 day' else interval '0' end) at time zone 'Europe/Amsterdam';
	new_end := new_start + coalesce(new.duration_minutes, 0) * interval '1 minute';
	old_start := (coalesce(old.day, today) + old.starts_at + case when old.starts_at < time '06:00' then interval '1 day' else interval '0' end) at time zone 'Europe/Amsterdam';

	moved_title := case
		when new_day <> coalesce(old.day, today) then new.title || ' is ' || split_part(private.dutch_time_span(new_start, new_end), ' – ', 1)
		when new_start <> old_start then new.title || ' begint om ' || private.format_clock_time(new_start)
		when new.duration_minutes is not null then new.title || ' duurt tot ' || private.format_clock_time(new_end)
	end;

	if moved_title is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		select told.member_id, 'events', moved_title,
			case when new_start <> old_start then 'Was ' || private.format_clock_time(old_start) || ' · ' else '' end || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=programma'
		from (
			select new.host_member_id as member_id
			union
			select staff.member_id
			from public.roster_entries as entry
			join public.blocks as block on block.id = entry.block_id
			join public.staff on staff.id = entry.staff_id and staff.event_id = event.id
			where block.starts_at < greatest(new_end, new_start + interval '1 minute')
				and block.ends_at > new_start
				and not private.is_roster_hidden(event.id)
		) as told
		where told.member_id is not null and told.member_id is distinct from private.current_member_id();
	end if;

	if not new.is_staff_only then
		perform private.request_deploy();
	end if;

	return null;
end;
$$;

revoke all on function private.tell_moved_part() from public, anon, authenticated, service_role;

create trigger tell_moved_part
	after update of day, starts_at, duration_minutes on public.programme_items
	for each row
	when (
		old.day is distinct from new.day
		or old.starts_at is distinct from new.starts_at
		or old.duration_minutes is distinct from new.duration_minutes
	)
	execute function private.tell_moved_part();
