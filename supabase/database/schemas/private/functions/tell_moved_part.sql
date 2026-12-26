-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.tell_moved_part()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	event public.events;
	today date;
	new_day date;
	old_day date;
	new_start timestamptz;
	new_end timestamptz;
	old_start timestamptz;
	moved_title text;
begin
	select * into event from public.events where id = new.event_id and kind = 'con' and status = 'published';

	select day into today from public.con_edition_days where id = private.con_day_at(event.id, now());

	-- No con, or one that is not on now; or a part of a day that is over.
	if today is null or greatest(new.day, old.day) < today then
		return null;
	end if;

	-- A time before six in the morning is in the night after its day.
	new_day := coalesce(new.day, today);
	old_day := coalesce(old.day, today);
	new_start := (new_day + new.starts_at + case when new.starts_at < time '06:00' then interval '1 day' else interval '0' end) at time zone 'Europe/Amsterdam';
	new_end := new_start + coalesce(new.duration_minutes, 0) * interval '1 minute';
	old_start := (old_day + old.starts_at + case when old.starts_at < time '06:00' then interval '1 day' else interval '0' end) at time zone 'Europe/Amsterdam';

	-- Another day than the one that is on is named: "Karaoke begint zondag 12:00".
	moved_title := case
		when new_start <> old_start and new_day = today and old_day = today then new.title || ' begint om ' || private.format_clock_time(new_start)
		when new_start <> old_start then new.title || ' begint ' || split_part(private.dutch_time_span(new_start, new_end), ' – ', 1)
		when new.duration_minutes is not null then new.title || ' duurt tot ' || private.format_clock_time(new_end)
	end;

	if moved_title is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		select told.member_id, 'events', moved_title,
			case
				when new_start = old_start then ''
				when new_day = today and old_day = today then 'Was ' || private.format_clock_time(old_start) || ' · '
				else 'Was ' || split_part(private.dutch_time_span(old_start, old_start), ' – ', 1) || ' · '
			end || event.name,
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
$function$;