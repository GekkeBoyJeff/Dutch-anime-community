-- A con's roster can be filled in two ways. The staff ticks its own blocks, as it did, or the event team puts everyone
-- in: then the staff passes on when they can, the team deals out the blocks, and nobody but the team sees the roster
-- until it is sent.
--
-- - con_editions.team_fills_roster and roster_sent_at: which way it is, and when the roster was sent.
-- - staff_days.available_from and available_until: the part of a day someone can come; both empty for the whole day. A
--   time before 6:00 is in the night after the day, as for its opening hours.
-- - staff_availability: that someone passed on when they can, and a line for the event team, which only the two of them
--   read.
-- - private.is_roster_hidden(): whether the roster is still being dealt out; the staff then reads no roster_entries.
-- - public.roster_phase(): two phases more: 'passing' (the staff passes on when they can) and 'dealing' (the event team
--   deals out, until it sends the roster).
-- - public.pass_availability(): saves what someone on the staff passes on.
-- - public.send_roster(): sends the roster, and tells everyone their blocks.
-- - public.remind_staff(): reminds the staff the event team names to choose a block, or to pass on when they can. The
--   roster's screen lists who still has to, so that rule stands there alone.
-- - public.choose_blocks(), private.tell_staff() and private.send_shift_reminders() know the second way.

alter table public.con_editions
	add column team_fills_roster boolean not null default false,
	add column roster_sent_at timestamptz;

grant update (team_fills_roster, roster_sent_at) on public.con_editions to authenticated;

alter table public.staff_days
	add column available_from time,
	add column available_until time,
	add constraint staff_days_part_check check (
		(available_from is null) = (available_until is null)
		and (can_come or available_from is null)
	);

create table public.staff_availability (
	staff_id bigint primary key references public.staff (id) on delete cascade,
	note text check (char_length(note) between 1 and 200),
	passed_at timestamptz not null default now()
);

alter table public.staff_availability enable row level security;
revoke all on public.staff_availability from anon, authenticated;
grant select on public.staff_availability to authenticated;

create policy "Who passed it on and the event team read it" on public.staff_availability
	for select to authenticated
	using (
		(select private.access_level('events')) = 'edit'
		or exists (
			select 1 from public.staff
			where staff.id = staff_availability.staff_id and staff.member_id = (select private.current_member_id())
		)
	);

create function private.is_roster_hidden(target_event bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1 from public.con_editions
		where event_id = target_event and team_fills_roster and roster_sent_at is null
	);
$$;

revoke all on function private.is_roster_hidden(bigint) from public, anon, authenticated, service_role;
grant execute on function private.is_roster_hidden(bigint) to authenticated;

drop policy "The event team and the staff read the roster" on public.roster_entries;

create policy "The event team reads the roster, the staff once it is sent" on public.roster_entries
	for select to authenticated
	using (
		exists (
			select 1 from public.staff
			where staff.id = roster_entries.staff_id
				and (select private.can_see_con(staff.event_id))
				and (
					(select private.access_level('events')) = 'edit'
					or not (select private.is_roster_hidden(staff.event_id))
				)
		)
	);

create or replace function public.roster_phase(target_event bigint)
returns text
language sql
stable
set search_path = ''
as $$
	select case
		when edition.team_fills_roster and edition.roster_sent_at is null then
			case when not has_begun and not is_closed then 'passing' else 'dealing' end
		when has_begun then 'on_the_day'
		when edition.team_fills_roster or is_closed then 'fixed'
		else 'open'
	end
	from public.con_editions as edition
	cross join lateral (
		select
			coalesce((now() at time zone 'Europe/Amsterdam')::date >= (
				select min(day.day) from public.con_edition_days as day where day.event_id = target_event
			), false) as has_begun,
			coalesce(now() > edition.signup_closes_at, false) as is_closed
	) as state
	where edition.event_id = target_event;
$$;

-- The stretches some blocks make: blocks of one day that follow each other are one stretch.
create function private.block_stretches(block_ids bigint[])
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
set search_path = ''
as $$
	with ordered as (
		select block.day_id, block.starts_at, block.ends_at,
			lag(block.ends_at) over (partition by block.day_id order by block.starts_at) as previous_end
		from public.blocks as block
		where block.id = any (block_ids)
	),
	numbered as (
		select ordered.*,
			count(*) filter (where previous_end is distinct from ordered.starts_at)
				over (partition by day_id order by ordered.starts_at) as stretch
		from ordered
	)
	select min(numbered.starts_at), max(numbered.ends_at)
	from numbered
	group by day_id, stretch
	order by 1;
$$;

-- Those stretches in words: "zaterdag 10:00 – 14:00, zondag 12:00 – 14:00"; null for no blocks.
create function private.format_block_stretches(block_ids bigint[])
returns text
language sql
stable
set search_path = ''
as $$
	select string_agg(private.dutch_time_span(stretch.starts_at, stretch.ends_at), ', ' order by stretch.starts_at)
	from private.block_stretches(block_ids) as stretch;
$$;

revoke all on function private.block_stretches(bigint[]) from public, anon, authenticated, service_role;
revoke all on function private.format_block_stretches(bigint[]) from public, anon, authenticated, service_role;

create function public.pass_availability(target_event bigint, days jsonb, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_staff_id bigint;
begin
	select staff.id into own_staff_id
	from public.staff
	where staff.event_id = target_event and staff.member_id = private.current_member_id();

	if own_staff_id is null then
		raise exception 'pass_availability: you are not on this con''s staff' using errcode = 'insufficient_privilege';
	end if;

	if public.roster_phase(target_event) <> 'passing' then
		raise exception 'pass_availability: the event team is dealing out the roster' using errcode = 'check_violation';
	end if;

	insert into public.staff_days (staff_id, day_id, can_come, available_from, available_until)
	select own_staff_id, con_day.id, passed.can_come, passed.available_from, passed.available_until
	from jsonb_to_recordset(days) as passed (day_id bigint, can_come boolean, available_from time, available_until time)
	join public.con_edition_days as con_day on con_day.id = passed.day_id and con_day.event_id = target_event
	on conflict (staff_id, day_id) do update
	set can_come = excluded.can_come, available_from = excluded.available_from, available_until = excluded.available_until;

	insert into public.staff_availability (staff_id, note)
	values (own_staff_id, nullif(trim(pass_availability.note), ''))
	on conflict (staff_id) do update set note = excluded.note, passed_at = now();
end;
$$;

create function public.send_roster(target_event bigint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	event_name text;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'send_roster: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select name into event_name from public.events where id = target_event and status = 'published' for update;

	if event_name is null or not private.is_roster_hidden(target_event) then
		raise exception 'send_roster: there is no roster to send' using errcode = 'check_violation';
	end if;

	update public.con_editions set roster_sent_at = now() where event_id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		staff.member_id,
		'events',
		case when own.spans is null then 'Het rooster van ' || event_name || ' is er' else 'Je blokken voor ' || event_name || ' zijn er' end,
		coalesce(upper(left(own.spans, 1)) || substr(own.spans, 2), 'Je bent deze keer niet ingedeeld.'),
		private.my_blocks_url(target_event)
	from public.staff
	cross join lateral (
		select private.format_block_stretches(array_agg(entry.block_id)) as spans
		from public.roster_entries as entry
		where entry.staff_id = staff.id
	) as own
	where staff.event_id = target_event and staff.member_id is not null;

	get diagnostics told = row_count;

	return told;
end;
$$;

create function public.remind_staff(target_event bigint, target_staff bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	phase text;
	closes_at timestamptz;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'remind_staff: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published';
	phase := public.roster_phase(target_event);

	if event.id is null or phase not in ('open', 'passing') then
		raise exception 'remind_staff: the staff has nothing to choose now' using errcode = 'check_violation';
	end if;

	select signup_closes_at into closes_at from public.con_editions where event_id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		staff.member_id,
		'reminders',
		case when phase = 'open' then 'Kies je blokken voor ' else 'Geef door wanneer je kunt: ' end || event.name,
		case
			when closes_at is null then 'Dat kan tot de con begint.'
			else 'Dat kan tot ' || split_part(private.dutch_time_span(closes_at, closes_at), ' – ', 1) || '.'
		end,
		private.my_blocks_url(target_event)
	from public.staff
	where staff.event_id = target_event and staff.id = any (target_staff) and staff.member_id is not null;

	get diagnostics told = row_count;

	return told;
end;
$$;

revoke all on function public.pass_availability(bigint, jsonb, text) from public, anon, authenticated, service_role;
revoke all on function public.send_roster(bigint) from public, anon, authenticated, service_role;
revoke all on function public.remind_staff(bigint, bigint[]) from public, anon, authenticated, service_role;
grant execute on function public.pass_availability(bigint, jsonb, text) to authenticated;
grant execute on function public.send_roster(bigint) to authenticated;
grant execute on function public.remind_staff(bigint, bigint[]) to authenticated;

create or replace function private.tell_staff(target_event bigint, member_ids bigint[])
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href)
	select
		member_id,
		'events',
		'Je staat in de staff van ' || event.name,
		case when edition.team_fills_roster then 'Geef door wanneer je kunt.' else 'Kies zelf je blokken.' end,
		private.my_blocks_url(event.id)
	from public.events as event
	join public.con_editions as edition on edition.event_id = event.id
	cross join unnest(member_ids) as member_id
	where event.id = target_event;
$$;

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

	if phase in ('passing', 'dealing') then
		raise exception 'choose_blocks: the event team deals out this roster' using errcode = 'check_violation';
	end if;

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
	on conflict (staff_id, day_id) do update
	-- A part of the day, passed on while the event team filled this roster, goes with a no.
	set can_come = excluded.can_come,
		available_from = case when excluded.can_come then staff_days.available_from end,
		available_until = case when excluded.can_come then staff_days.available_until end;
end;
$$;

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
$$;
