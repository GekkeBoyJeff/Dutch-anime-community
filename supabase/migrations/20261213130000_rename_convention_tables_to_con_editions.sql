-- Renames the two tables of a con's edition after what they hold: conventions becomes con_editions (one row per edition
-- of a con, an event of kind 'con', with its roster settings and the facts for the day) and convention_days becomes
-- con_edition_days (the days of that edition with their opening hours). The name conventions then stays free for the
-- con that comes back every year, of which these rows are the editions. Nothing changes for whoever uses the
-- dashboard: the rows, the columns and what they mean stay the same.
--
-- A table that is renamed keeps its rows, policies, grants and foreign keys, and the policies and foreign keys of the
-- tables that point at it (blocks, staff_days, scans) follow it by themselves. What carries the old name is renamed
-- with it: the primary keys and their indexes, the other constraints, the sequence of the days, and the trigger that
-- makes the row for every con. A function finds a table in its body by name only when it runs, so the six functions
-- that read these tables are made again with the new names and are otherwise the same; create or replace keeps their
-- grants.


-- ---------------------------------------------------------------------------------------------------
-- 1. The tables and their constraints
-- ---------------------------------------------------------------------------------------------------

-- Renaming a primary key or a unique key renames its index as well.
alter table public.conventions rename to con_editions;

alter table public.con_editions rename constraint conventions_pkey to con_editions_pkey;
alter table public.con_editions rename constraint conventions_event_id_fkey to con_editions_event_id_fkey;
alter table public.con_editions rename constraint conventions_block_minutes_check to con_editions_block_minutes_check;
alter table public.con_editions rename constraint conventions_min_per_block_check to con_editions_min_per_block_check;
alter table public.con_editions rename constraint conventions_max_per_block_check to con_editions_max_per_block_check;
alter table public.con_editions rename constraint conventions_staff_entrance_check to con_editions_staff_entrance_check;
alter table public.con_editions rename constraint conventions_stand_check to con_editions_stand_check;
alter table public.con_editions rename constraint conventions_ticket_url_check to con_editions_ticket_url_check;
alter table public.con_editions rename constraint conventions_check to con_editions_check;

alter table public.convention_days rename to con_edition_days;

alter table public.con_edition_days rename constraint convention_days_pkey to con_edition_days_pkey;
alter table public.con_edition_days rename constraint convention_days_event_id_fkey to con_edition_days_event_id_fkey;
alter table public.con_edition_days rename constraint convention_days_event_id_day_key to con_edition_days_event_id_day_key;
alter table public.con_edition_days rename constraint convention_days_check to con_edition_days_check;
alter sequence public.convention_days_id_seq rename to con_edition_days_id_seq;


-- ---------------------------------------------------------------------------------------------------
-- 2. The trigger that makes the row
-- ---------------------------------------------------------------------------------------------------

-- Every con gets its edition row with the standard values the moment it is made. Renaming the function and the trigger
-- keeps the trigger on events and the function's grants; its body names the table, so it is made again.
alter function private.create_convention_settings() rename to create_con_edition;
alter trigger create_convention_settings on public.events rename to create_con_edition;

create or replace function private.create_con_edition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.con_editions (event_id) values (new.id);
	return new;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. The functions that read the tables
-- ---------------------------------------------------------------------------------------------------

-- The phase of a con's roster: 'open', 'fixed' or 'on_the_day' (the top of create_conventions says what each allows).
-- The dashboard asks it too, so the strip above the roster always agrees with what the functions below allow. SECURITY
-- INVOKER: it reads the con's days and settings, which everyone who sees the event may read.
create or replace function public.roster_phase(target_event bigint)
returns text
language sql
stable
set search_path = ''
as $$
	select case
		when (now() at time zone 'Europe/Amsterdam')::date >= (
			select min(day.day) from public.con_edition_days as day where day.event_id = target_event
		) then 'on_the_day'
		when edition.signup_closes_at is null or now() <= edition.signup_closes_at then 'open'
		else 'fixed'
	end
	from public.con_editions as edition
	where edition.event_id = target_event;
$$;

-- RPC for the event team: makes the blocks of one day from its opening hours, each block_minutes long and the last
-- one shorter when the day does not end on a whole block. Called after the days are saved. It replaces the day's
-- blocks, so it refuses once someone stands in one of them: moving blocks under people would put them where they
-- never chose to be. Returns how many blocks the day has.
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
	day_end := (day.day + day.closes_at) at time zone 'Europe/Amsterdam';

	while block_start < day_end loop
		block_end := least(block_start + make_interval(mins => minutes), day_end);
		insert into public.blocks (day_id, starts_at, ends_at) values (target_day, block_start, block_end);
		made := made + 1;
		block_start := block_end;
	end loop;

	return made;
end;
$$;

-- RPC for someone on the staff: says whether they can come on a day and which of its blocks they stand in. What is
-- allowed depends on the phase:
--   open        any block that is not full; leaving a block freely.
--   fixed and on the day  only joining a gap; leaving goes through request_withdrawal().
-- A block that has started is never changed. The con is locked (FOR UPDATE on its event) while the blocks are
-- counted, so two people can never take the last place in a block together.
create or replace function public.choose_blocks(target_day bigint, can_come boolean, chosen_blocks bigint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	day public.con_edition_days;
	edition public.con_editions;
	own_staff_id bigint;
	phase text;
	block public.blocks;
	taken integer;
	is_chosen boolean;
	is_in boolean;
begin
	select * into day from public.con_edition_days where id = target_day;

	if day.id is null then
		raise exception 'choose_blocks: no such day' using errcode = 'no_data_found';
	end if;

	select staff.id into own_staff_id
	from public.staff
	where staff.event_id = day.event_id and staff.member_id = private.current_member_id();

	if own_staff_id is null then
		raise exception 'choose_blocks: you are not on this con''s staff' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = day.event_id for update;
	select * into edition from public.con_editions where event_id = day.event_id;
	phase := public.roster_phase(day.event_id);

	for block in select * from public.blocks where day_id = target_day order by starts_at loop
		is_chosen := can_come and block.id = any (coalesce(chosen_blocks, '{}'));
		is_in := exists (select 1 from public.roster_entries where block_id = block.id and staff_id = own_staff_id);

		continue when is_chosen = is_in;

		if block.starts_at <= now() then
			raise exception 'choose_blocks: the block has started' using errcode = 'check_violation';
		end if;

		if is_in then
			if phase <> 'open' then
				raise exception 'choose_blocks: the roster is fixed; ask the event team' using errcode = 'check_violation';
			end if;

			delete from public.roster_entries where block_id = block.id and staff_id = own_staff_id;
			continue;
		end if;

		select count(*) into taken from public.roster_entries where block_id = block.id;

		if phase = 'open' and taken >= edition.max_per_block then
			raise exception 'choose_blocks: the block is full' using errcode = 'check_violation';
		end if;

		if phase <> 'open' and taken >= edition.min_per_block then
			raise exception 'choose_blocks: the roster is fixed; only a gap can be filled' using errcode = 'check_violation';
		end if;

		insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff_id);
	end loop;

	insert into public.staff_days (staff_id, day_id, can_come)
	values (own_staff_id, target_day, choose_blocks.can_come)
	on conflict (staff_id, day_id) do update set can_come = excluded.can_come;
end;
$$;

-- RPC for the event team: plans someone from the staff into a block ("Inplannen"), in every phase, as long as the
-- block has not started and is not full. They get a notification and count as coming that day.
create or replace function public.assign_to_block(target_block bigint, target_staff bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	block public.blocks;
	own_staff public.staff;
	edition public.con_editions;
	event_name text;
	taken integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'assign_to_block: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select * into own_staff from public.staff where id = target_staff;

	if block.id is null or own_staff.id is null or not exists (
		select 1 from public.con_edition_days as day where day.id = block.day_id and day.event_id = own_staff.event_id
	) then
		raise exception 'assign_to_block: no such block or staff on this con' using errcode = 'no_data_found';
	end if;

	select name into event_name from public.events where id = own_staff.event_id for update;
	select * into edition from public.con_editions where event_id = own_staff.event_id;

	if block.starts_at <= now() then
		raise exception 'assign_to_block: the block has started' using errcode = 'check_violation';
	end if;

	select count(*) into taken from public.roster_entries where block_id = target_block;

	if taken >= edition.max_per_block then
		raise exception 'assign_to_block: the block is full' using errcode = 'check_violation';
	end if;

	insert into public.roster_entries (block_id, staff_id) values (target_block, target_staff)
	on conflict do nothing;

	insert into public.staff_days (staff_id, day_id, can_come) values (target_staff, block.day_id, true)
	on conflict (staff_id, day_id) do update set can_come = true;

	if own_staff.member_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			own_staff.member_id,
			'events',
			'Je bent ingepland',
			private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event_name,
			private.my_blocks_url(own_staff.event_id)
		);
	end if;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. The functions of the scanner that read the days
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member may scan at a con: on a day of the con, published, for whoever may use Apps or is on the
-- con's own staff (as in change_card_scanning).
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
		join public.con_edition_days as con_day on con_day.event_id = event.id
		where event.id = target_event
			and event.kind = 'con'
			and event.status = 'published'
			and con_day.day = (now() at time zone 'Europe/Amsterdam')::date
	)
	and (private.access_level('apps') = 'edit' or private.is_con_staff(target_event));
$$;

-- The one writer of scans: counts a visitor once per con, on today's day of the con, and says when they were counted
-- (as in change_card_scanning).
create or replace function private.count_visit(target_event bigint, visitor public.members, is_card_scan boolean)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	today public.con_edition_days;
	counted public.scans;
	is_new boolean := false;
	answer public.card_scan;
begin
	select * into today
	from public.con_edition_days
	where event_id = target_event and day = (now() at time zone 'Europe/Amsterdam')::date;

	select * into counted
	from public.scans
	where scans.event_id = target_event and scans.member_id = visitor.id
	order by scans.scanned_at
	limit 1;

	if counted.id is null then
		insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
		values (
			target_event,
			today.id,
			visitor.id,
			private.current_member_id(),
			not exists (select 1 from public.scans where scans.member_id = visitor.id)
		)
		on conflict on constraint scans_day_id_member_id_key do nothing
		returning * into counted;

		is_new := counted.id is not null;

		-- Another scanner counted the same card a moment ago.
		if not is_new then
			select * into counted from public.scans where scans.day_id = today.id and scans.member_id = visitor.id;
		end if;
	end if;

	select
		is_new,
		visitor.id,
		counted.day_id,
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
