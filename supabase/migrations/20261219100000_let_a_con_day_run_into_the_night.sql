-- A day of a con can run into the night: one that closes at 1:00 closes the morning after. The opening hours stay two
-- times of day, and a closing time no later than the opening time is of the next day. It has to be before 6:00, so a day
-- that closes before it opens by mistake (18:00 to 8:00) is still refused.
--
-- - con_edition_days_check: a day closes after it opens, or in the night after it.
-- - private.con_day_closes_at(): the moment a day closes.
-- - private.con_day_at(): the day of a con that is on at a moment: that day's own, or the day before until it closes in
--   the night.
-- - public.generate_blocks(): the blocks of a day run on until it closes.
-- - private.can_scan(), private.count_visit() and public.undo_visit(): scanning goes on until the day closes, a visit in
--   the night counts for the day that is on, and one from before midnight can still be taken back then.

alter table public.con_edition_days
	drop constraint con_edition_days_check,
	add constraint con_edition_days_check check (closes_at > opens_at or closes_at < time '06:00');

create function private.con_day_closes_at(con_day public.con_edition_days)
returns timestamptz
language sql
stable
set search_path = ''
as $$
	select (
		con_day.day
		+ con_day.closes_at
		+ case when con_day.closes_at <= con_day.opens_at then interval '1 day' else interval '0' end
	) at time zone 'Europe/Amsterdam';
$$;

create function private.con_day_at(target_event bigint, moment timestamptz)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
	select con_day.id
	from public.con_edition_days as con_day
	cross join (select (moment at time zone 'Europe/Amsterdam')::date as day) as today
	where con_day.event_id = target_event
		and (
			con_day.day = today.day
			or (
				con_day.day = today.day - 1
				and con_day.closes_at <= con_day.opens_at
				and moment < private.con_day_closes_at(con_day)
			)
		)
	order by con_day.day
	limit 1;
$$;

revoke all on function private.con_day_closes_at(public.con_edition_days) from public, anon, authenticated, service_role;
revoke all on function private.con_day_at(bigint, timestamptz) from public, anon, authenticated, service_role;

create or replace function public.generate_blocks(target_day bigint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	day public.con_edition_days;
	minutes integer;
	block_start timestamptz;
	block_end timestamptz;
	day_end timestamptz;
	made integer := 0;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'generate_blocks: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into day from public.con_edition_days where id = target_day;

	if day.id is null then
		raise exception 'generate_blocks: no such day' using errcode = 'no_data_found';
	end if;

	perform 1 from public.events where id = day.event_id for update;

	if exists (
		select 1 from public.roster_entries as entry join public.blocks as block on block.id = entry.block_id
		where block.day_id = target_day
	) then
		raise exception 'generate_blocks: people stand in this day''s blocks' using errcode = 'check_violation';
	end if;

	select block_minutes into minutes from public.con_editions where event_id = day.event_id;

	delete from public.blocks where day_id = target_day;

	-- The opening hours are Dutch time; at time zone turns them into a moment, summer or winter time alike.
	block_start := (day.day + day.opens_at) at time zone 'Europe/Amsterdam';
	day_end := private.con_day_closes_at(day);

	while block_start < day_end loop
		block_end := least(block_start + make_interval(mins => minutes), day_end);
		insert into public.blocks (day_id, starts_at, ends_at) values (target_day, block_start, block_end);
		made := made + 1;
		block_start := block_end;
	end loop;

	return made;
end;
$$;

create or replace function private.can_scan(target_event bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.events as event
		where event.id = target_event
			and event.status = 'published'
			and (
				(
					event.kind = 'con'
					and private.con_day_at(event.id, now()) is not null
					and (private.access_level('apps') = 'edit' or private.is_con_staff(event.id))
				)
				or (
					event.kind = 'meetup'
					and (now() at time zone 'Europe/Amsterdam')::date
						between (event.starts_at at time zone 'Europe/Amsterdam')::date
						and (coalesce(event.ends_at, event.starts_at) at time zone 'Europe/Amsterdam')::date
					and (private.access_level('apps') = 'edit' or private.access_level('events') = 'edit')
				)
			)
	);
$$;

create or replace function private.count_visit(target_event bigint, visitor public.members, is_card_scan boolean)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	today date := (now() at time zone 'Europe/Amsterdam')::date;
	counted public.scans;
	is_new boolean := false;
	answer public.card_scan;
begin
	select * into counted
	from public.scans
	where scans.event_id = target_event and scans.member_id = visitor.id
	order by scans.scanned_at
	limit 1;

	if counted.id is null then
		insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
		values (
			target_event,
			private.con_day_at(target_event, now()),
			visitor.id,
			private.current_member_id(),
			not exists (select 1 from public.scans where scans.member_id = visitor.id)
		)
		on conflict on constraint scans_event_id_scanned_on_member_id_key do nothing
		returning * into counted;

		is_new := counted.id is not null;

		-- Another scanner counted the same card a moment ago.
		if not is_new then
			select * into counted
			from public.scans
			where scans.event_id = target_event and scans.scanned_on = today and scans.member_id = visitor.id;
		end if;
	end if;

	select
		is_new,
		visitor.id,
		counted.scanned_on,
		counted.scanned_at,
		(select count(*)::integer from public.scans where scans.member_id = visitor.id),
		coalesce(visitor.display_name, visitor.discord_name),
		visitor.discord_handle,
		visitor.card_photo_url,
		case when is_card_scan then visitor.favourite_anime end,
		visitor.rank,
		case when is_card_scan then private.is_banned(visitor.id) end,
		case when is_card_scan then private.banned_since(visitor.id) end
	into answer;

	return answer;
end;
$$;

create or replace function public.undo_visit(target_event bigint, target_member bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
	if not private.can_scan(target_event) then
		raise exception 'undo_visit: taking back a visit is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.scans
	where scans.event_id = target_event
		and scans.member_id = target_member
		and scans.scanned_on >= coalesce(
			(select con_day.day from public.con_edition_days as con_day where con_day.id = private.con_day_at(target_event, now())),
			(now() at time zone 'Europe/Amsterdam')::date
		);
end;
$$;
