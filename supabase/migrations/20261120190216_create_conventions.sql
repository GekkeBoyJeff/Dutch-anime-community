-- A con and the con day: the days of a con with their opening hours, the staff (a member, or someone without an
-- account as just a name), the roster in blocks of 2 hours, what the staff brings along (meenemen), and the member
-- cards scanned at the DAC stand.
--
-- A con is not a table of its own: it is an event of kind 'con' (migration create_events), so it has its page, photo,
-- programme and place like any event. What only a con has is here: its roster settings (conventions, one row per con),
-- its days, and everything that hangs on those.
--
-- Who may do what: the event team (edit access to Evenementen) sets a con up, adds staff, plans people into blocks and
-- decides when someone cannot make it. Someone on a con's staff reads its roster and staff, picks their own blocks,
-- ticks their own things to bring and scans cards on the day. Other members see a con's days and opening hours with
-- the event, nothing of its staff. Nothing here is for anon.
--
-- The roster has three phases (private.roster_phase below), because staff stands at a con with one hand and bad wifi,
-- and the event manager must be able to count on who stands there:
--   open        until the closing date: staff choose and change their own blocks; a block is full at the maximum.
--   fixed       after it: staff can only fill a gap (a block under the minimum); getting out goes through a request
--               ("Ik kan toch niet") that the event team decides on.
--   on the day  from the first day of the con: as fixed, and a block that has started is fixed for everyone.


-- ---------------------------------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------------------------------

-- The roster settings and the facts for the day of one con. Made by a trigger for every event of kind con (section 4),
-- so every con has exactly one; it goes when the event goes.
create table public.conventions (
	event_id bigint primary key references public.events (id) on delete cascade,
	-- How long a block is. 2 hours is the standard; a day that does not end on a whole block gets a shorter last one.
	block_minutes integer not null default 120 check (block_minutes in (60, 90, 120, 180, 240)),
	-- Below the minimum a block is a gap; at the maximum it is full.
	min_per_block integer not null default 3 check (min_per_block between 1 and 50),
	max_per_block integer not null default 6 check (max_per_block between 1 and 50),
	-- Until when staff choose their own blocks ("Inschrijven kan tot"). Null: open until the con starts.
	signup_closes_at timestamptz,
	-- Op de dag: when the stand is set up, where staff gets in, the stand's number.
	setup_at timestamptz,
	staff_entrance text check (char_length(staff_entrance) between 1 and 100),
	stand text check (char_length(stand) between 1 and 100),
	-- Whether visitors need their own con ticket, and where it is sold. The event page says so, with the link.
	needs_con_ticket boolean not null default false,
	ticket_url text check (char_length(ticket_url) between 1 and 300),
	check (min_per_block <= max_per_block)
);

alter table public.conventions enable row level security;

-- One day of a con with its own opening hours, in Dutch time (Friday 12:00 – 18:00, Saturday 10:00 – 18:00, …).
create table public.convention_days (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	day date not null,
	opens_at time not null,
	closes_at time not null check (closes_at > opens_at),
	unique (event_id, day)
);

alter table public.convention_days enable row level security;

-- One block of the roster on one day. Only generate_blocks() writes blocks, from the day's opening hours.
create table public.blocks (
	id bigint generated always as identity primary key,
	day_id bigint not null references public.convention_days (id) on delete cascade,
	starts_at timestamptz not null,
	ends_at timestamptz not null check (ends_at > starts_at),
	unique (day_id, starts_at)
);

alter table public.blocks enable row level security;

-- Who helps at a con: a member, or someone without an account as just a name (a friend of the stand, someone from
-- the organisation). A name gets no notifications; the event team plans them in. Members stay on the roster under
-- "Verwijderd lid" when they delete their account (their members row stays, emptied).
create table public.staff (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	member_id bigint references public.members (id) on delete cascade,
	name text check (char_length(trim(name)) between 1 and 60),
	-- Who added them, for "Fleur deelt hem in" under a name.
	added_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	check (num_nonnulls(member_id, name) = 1),
	unique (event_id, member_id)
);

create index staff_member_id_idx on public.staff (member_id);
create index staff_added_by_idx on public.staff (added_by);

alter table public.staff enable row level security;

-- Whether someone on the staff can come on a day ("Ik kan op zaterdag"). No row: they said nothing yet ("Nog niets").
-- Written by choose_blocks() and assign_to_block().
create table public.staff_days (
	staff_id bigint not null references public.staff (id) on delete cascade,
	day_id bigint not null references public.convention_days (id) on delete cascade,
	can_come boolean not null,
	primary key (staff_id, day_id)
);

create index staff_days_day_id_idx on public.staff_days (day_id);

alter table public.staff_days enable row level security;

-- Who stands in which block. Only the functions in section 5 write here, so the phase, the minimum and the maximum
-- are always checked with the con locked.
create table public.roster_entries (
	block_id bigint not null references public.blocks (id) on delete cascade,
	staff_id bigint not null references public.staff (id) on delete cascade,
	-- Who put them there: themselves, or the event team.
	assigned_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	primary key (block_id, staff_id)
);

create index roster_entries_staff_id_idx on public.roster_entries (staff_id);
create index roster_entries_assigned_by_idx on public.roster_entries (assigned_by);

alter table public.roster_entries enable row level security;

-- A request "Ik kan toch niet" once the roster is fixed: its blocks run from starts_at to ends_at on one day. The
-- event team keeps them on (kept) or takes them out (removed).
create type public.withdrawal_status as enum ('open', 'kept', 'removed');

create table public.roster_withdrawals (
	id bigint generated always as identity primary key,
	staff_id bigint not null references public.staff (id) on delete cascade,
	starts_at timestamptz not null,
	ends_at timestamptz not null check (ends_at > starts_at),
	-- Why, when they want to say ("Mijn trein naar huis gaat om 15:30.").
	reason text check (char_length(reason) <= 200),
	status public.withdrawal_status not null default 'open',
	created_at timestamptz not null default now(),
	decided_at timestamptz,
	decided_by bigint references public.members (id) on delete set null
);

create index roster_withdrawals_staff_id_idx on public.roster_withdrawals (staff_id);
create index roster_withdrawals_decided_by_idx on public.roster_withdrawals (decided_by);

alter table public.roster_withdrawals enable row level security;

-- What the staff brings to a con, and who brings it. Only who brings a thing ticks it as packed.
create table public.packing_list (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	name text not null check (char_length(trim(name)) between 1 and 100),
	staff_id bigint not null references public.staff (id) on delete cascade,
	is_packed boolean not null default false
);

create index packing_list_event_id_idx on public.packing_list (event_id);
create index packing_list_staff_id_idx on public.packing_list (staff_id);

alter table public.packing_list enable row level security;

-- A member card scanned at the stand: one visit. The same card counts once per con day (unique). is_first_visit
-- says whether this was the member's first scan ever ("eerste keer bij de stand").
create table public.scans (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	day_id bigint not null references public.convention_days (id) on delete cascade,
	member_id bigint not null references public.members (id) on delete cascade,
	scanned_by bigint references public.members (id) on delete set null,
	scanned_at timestamptz not null default now(),
	is_first_visit boolean not null,
	unique (day_id, member_id)
);

create index scans_event_id_scanned_at_idx on public.scans (event_id, scanned_at);
create index scans_member_id_idx on public.scans (member_id);
create index scans_scanned_by_idx on public.scans (scanned_by);

alter table public.scans enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member is on the staff of a con. SECURITY DEFINER so the policies on staff can ask it without
-- running into their own policy (that would loop).
create function private.is_con_staff(target_event bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.staff
		where staff.event_id = target_event
			and staff.member_id = (select private.current_member_id())
	);
$$;

-- Whether the signed-in member may see a con's staff, roster and packing list: the event team, or its own staff.
create function private.can_see_con(target_event bigint)
returns boolean
language sql
stable
set search_path = ''
as $$
	select private.access_level('events') = 'edit' or private.is_con_staff(target_event);
$$;

-- The phase of a con's roster: 'open', 'fixed' or 'on_the_day' (see the top of this file). The dashboard asks it too,
-- so the strip above the roster always agrees with what the functions below allow. SECURITY INVOKER: it reads the
-- con's days and settings, which everyone who sees the event may read.
create function public.roster_phase(target_event bigint)
returns text
language sql
stable
set search_path = ''
as $$
	select case
		when (now() at time zone 'Europe/Amsterdam')::date >= (
			select min(day.day) from public.convention_days as day where day.event_id = target_event
		) then 'on_the_day'
		when convention.signup_closes_at is null or now() <= convention.signup_closes_at then 'open'
		else 'fixed'
	end
	from public.conventions as convention
	where convention.event_id = target_event;
$$;

-- "Zaterdag 14:00 – 16:00": a stretch of a day in Dutch, for notifications.
create function private.dutch_time_span(starts_at timestamptz, ends_at timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
	select (array['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'])[
			extract(dow from starts_at at time zone 'Europe/Amsterdam')::integer + 1
		]
		|| ' ' || to_char(starts_at at time zone 'Europe/Amsterdam', 'HH24:MI')
		|| ' – ' || to_char(ends_at at time zone 'Europe/Amsterdam', 'HH24:MI');
$$;

-- Whether a member is banned from the Discord server. Leden (phase 6.5) brings the bans; until then nobody is, and
-- this always says no. Leden replaces this function (create or replace) with a lookup in its bans table, and
-- banned_since() with the date of that ban, so scan_member_card() shows it without changing.
create function private.is_banned(target_member bigint)
returns boolean
language sql
stable
set search_path = ''
as $$
	select false;
$$;

create function private.banned_since(target_member bigint)
returns date
language sql
stable
set search_path = ''
as $$
	select null::date;
$$;

-- The address of the page where someone on the staff picks their blocks.
create function private.my_blocks_url(target_event bigint)
returns text
language sql
immutable
set search_path = ''
as $$
	select '/dashboard/evenementen/mijn-blokken/?id=' || target_event;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.conventions, public.convention_days, public.blocks, public.staff, public.staff_days,
	public.roster_entries, public.roster_withdrawals, public.packing_list, public.scans
from public, anon, authenticated, service_role;

-- conventions: read with the event (the events policy decides, through the subquery); changed by the event team.
-- Made and removed only with the event, so there is no insert or delete grant.
create policy "Members read the settings of the cons they see"
on public.conventions for select
to authenticated
using (exists (select 1 from public.events as event where event.id = conventions.event_id));

create policy "The event team changes a con's settings"
on public.conventions for update
to authenticated
using ((select private.access_level('events')) = 'edit')
with check ((select private.access_level('events')) = 'edit');

grant select on public.conventions to authenticated;
grant update (
	block_minutes, min_per_block, max_per_block, signup_closes_at, setup_at, staff_entrance, stand, needs_con_ticket,
	ticket_url
) on public.conventions to authenticated;

-- convention_days: read with the event; the event team adds, changes and removes days, only of a con.
create policy "Members read the days of the cons they see"
on public.convention_days for select
to authenticated
using (exists (select 1 from public.events as event where event.id = convention_days.event_id));

create policy "The event team adds days to a con"
on public.convention_days for insert
to authenticated
with check (
	(select private.access_level('events')) = 'edit'
	and exists (select 1 from public.events as event where event.id = convention_days.event_id and event.kind = 'con')
);

create policy "The event team changes days"
on public.convention_days for update
to authenticated
using ((select private.access_level('events')) = 'edit')
with check ((select private.access_level('events')) = 'edit');

create policy "The event team removes days"
on public.convention_days for delete
to authenticated
using ((select private.access_level('events')) = 'edit');

grant select, delete on public.convention_days to authenticated;
grant insert (event_id, day, opens_at, closes_at), update (day, opens_at, closes_at) on public.convention_days to authenticated;

-- blocks: read with the day; written only by generate_blocks().
create policy "Members read the blocks of the cons they see"
on public.blocks for select
to authenticated
using (exists (select 1 from public.convention_days as day where day.id = blocks.day_id));

grant select on public.blocks to authenticated;

-- staff: who helps is for the event team and the staff itself. The event team adds and removes people.
create policy "The event team and the staff read the staff"
on public.staff for select
to authenticated
using ((select private.can_see_con(staff.event_id)));

create policy "The event team adds staff to a con"
on public.staff for insert
to authenticated
with check (
	(select private.access_level('events')) = 'edit'
	and exists (select 1 from public.events as event where event.id = staff.event_id and event.kind = 'con')
);

create policy "The event team removes staff"
on public.staff for delete
to authenticated
using ((select private.access_level('events')) = 'edit');

grant select, delete on public.staff to authenticated;
grant insert (event_id, member_id, name) on public.staff to authenticated;

-- staff_days and roster_entries: read by the event team and the staff; written only by the functions in section 5.
create policy "The event team and the staff read who can come which day"
on public.staff_days for select
to authenticated
using (exists (
	select 1 from public.staff where staff.id = staff_days.staff_id and (select private.can_see_con(staff.event_id))
));

create policy "The event team and the staff read the roster"
on public.roster_entries for select
to authenticated
using (exists (
	select 1 from public.staff where staff.id = roster_entries.staff_id and (select private.can_see_con(staff.event_id))
));

grant select on public.staff_days, public.roster_entries to authenticated;

-- roster_withdrawals: a request is for who asked it and the event team, who decides; written only by the functions.
create policy "Members read their own requests; the event team reads all"
on public.roster_withdrawals for select
to authenticated
using (
	(select private.access_level('events')) = 'edit'
	or exists (
		select 1
		from public.staff
		where staff.id = roster_withdrawals.staff_id and staff.member_id = (select private.current_member_id())
	)
);

grant select on public.roster_withdrawals to authenticated;

-- packing_list: the staff and the event team see everything; the event team adds and removes things; only who
-- brings a thing ticks it, also when that is the event manager and the thing is someone else's (DS6-22 4.2).
create policy "The event team and the staff read the packing list"
on public.packing_list for select
to authenticated
using ((select private.can_see_con(packing_list.event_id)));

create policy "The event team adds things to bring"
on public.packing_list for insert
to authenticated
with check (
	(select private.access_level('events')) = 'edit'
	and exists (
		select 1 from public.staff where staff.id = packing_list.staff_id and staff.event_id = packing_list.event_id
	)
);

create policy "Who brings a thing ticks it"
on public.packing_list for update
to authenticated
using (exists (
	select 1
	from public.staff
	where staff.id = packing_list.staff_id and staff.member_id = (select private.current_member_id())
))
with check (exists (
	select 1
	from public.staff
	where staff.id = packing_list.staff_id and staff.member_id = (select private.current_member_id())
));

create policy "The event team removes things to bring"
on public.packing_list for delete
to authenticated
using ((select private.access_level('events')) = 'edit');

grant select, delete on public.packing_list to authenticated;
grant insert (event_id, name, staff_id), update (is_packed) on public.packing_list to authenticated;

-- scans: the counts are for the event team and the con's staff; a member reads their own scans (the visits on their
-- card). Written only by scan_member_card().
create policy "Staff, event team and the member read scans"
on public.scans for select
to authenticated
using (
	member_id = (select private.current_member_id())
	or (select private.can_see_con(scans.event_id))
);

grant select on public.scans to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 4. Triggers
-- ---------------------------------------------------------------------------------------------------

-- Every con gets its settings row with the standard values the moment it is made.
create function private.create_convention_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.conventions (event_id) values (new.id);
	return new;
end;
$$;

create trigger create_convention_settings
after insert on public.events
for each row
when (new.kind = 'con')
execute function private.create_convention_settings();

-- A member added to the staff gets a notification, and then picks their own blocks. A name gets nothing: it has no
-- account.
create function private.notify_new_staff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.member_id is null then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select new.member_id, 'events', 'Je staat in de staff van ' || event.name, 'Kies zelf je blokken van 2 uur.',
		private.my_blocks_url(new.event_id)
	from public.events as event
	where event.id = new.event_id;
	return new;
end;
$$;

create trigger notify_new_staff
after insert on public.staff
for each row execute function private.notify_new_staff();


-- ---------------------------------------------------------------------------------------------------
-- 5. What the dashboard calls
-- ---------------------------------------------------------------------------------------------------

-- RPC for the event team: makes the blocks of one day from its opening hours, each block_minutes long and the last
-- one shorter when the day does not end on a whole block. Called after the days are saved. It replaces the day's
-- blocks, so it refuses once someone stands in one of them: moving blocks under people would put them where they
-- never chose to be. Returns how many blocks the day has.
create function public.generate_blocks(target_day bigint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	day public.convention_days;
	minutes integer;
	block_start timestamptz;
	block_end timestamptz;
	day_end timestamptz;
	made integer := 0;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'generate_blocks: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into day from public.convention_days where id = target_day;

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

	select block_minutes into minutes from public.conventions where event_id = day.event_id;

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
-- allowed depends on the phase (see the top of this file):
--   open        any block that is not full; leaving a block freely.
--   fixed and on the day  only joining a gap; leaving goes through request_withdrawal().
-- A block that has started is never changed. The con is locked (FOR UPDATE on its event) while the blocks are
-- counted, so two people can never take the last place in a block together.
create function public.choose_blocks(target_day bigint, can_come boolean, chosen_blocks bigint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	day public.convention_days;
	convention public.conventions;
	own_staff_id bigint;
	phase text;
	block public.blocks;
	taken integer;
	is_chosen boolean;
	is_in boolean;
begin
	select * into day from public.convention_days where id = target_day;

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
	select * into convention from public.conventions where event_id = day.event_id;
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

		if phase = 'open' and taken >= convention.max_per_block then
			raise exception 'choose_blocks: the block is full' using errcode = 'check_violation';
		end if;

		if phase <> 'open' and taken >= convention.min_per_block then
			raise exception 'choose_blocks: the roster is fixed; only a gap can be filled' using errcode = 'check_violation';
		end if;

		insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff_id);
	end loop;

	insert into public.staff_days (staff_id, day_id, can_come)
	values (own_staff_id, target_day, choose_blocks.can_come)
	on conflict (staff_id, day_id) do update set can_come = excluded.can_come;
end;
$$;

-- RPC for someone on the staff once the roster is fixed: "Ik kan toch niet" for some of their own blocks on one day.
-- Until the event team decides, they stay on the roster. The event's contact person gets a notification. Returns the
-- request's id.
create function public.request_withdrawal(chosen_blocks bigint[], reason text default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_staff public.staff;
	event public.events;
	first_start timestamptz;
	last_end timestamptz;
	day_count integer;
	own_count integer;
	new_id bigint;
begin
	select count(distinct block.day_id), min(block.starts_at), max(block.ends_at), count(entry.block_id)
	into day_count, first_start, last_end, own_count
	from public.blocks as block
	left join public.roster_entries as entry
		on entry.block_id = block.id
		and entry.staff_id in (select staff.id from public.staff where staff.member_id = private.current_member_id())
	where block.id = any (coalesce(chosen_blocks, '{}'));

	if day_count <> 1 or own_count <> cardinality(chosen_blocks) then
		raise exception 'request_withdrawal: pick your own blocks of one day' using errcode = 'check_violation';
	end if;

	select staff.* into own_staff
	from public.staff
	join public.roster_entries as entry on entry.staff_id = staff.id
	where entry.block_id = chosen_blocks[1] and staff.member_id = private.current_member_id();

	select * into event from public.events where id = own_staff.event_id;

	if public.roster_phase(event.id) = 'open' then
		raise exception 'request_withdrawal: the roster is still open; change your blocks yourself' using errcode = 'check_violation';
	end if;

	if first_start <= now() then
		raise exception 'request_withdrawal: the block has started' using errcode = 'check_violation';
	end if;

	insert into public.roster_withdrawals (staff_id, starts_at, ends_at, reason)
	values (own_staff.id, first_start, last_end, nullif(trim(request_withdrawal.reason), ''))
	returning id into new_id;

	if event.created_by is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		select event.created_by, 'events', coalesce(member.display_name, member.discord_name) || ' kan toch niet',
			private.dutch_time_span(first_start, last_end) || ' · ' || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster'
		from public.members as member
		where member.id = own_staff.member_id;
	end if;

	return new_id;
end;
$$;

-- RPC for the event team: decides a request "Ik kan toch niet". Kept (remove false): they stay on and get a
-- notification. Removed: they leave the blocks of the request that have not started, and get a notification; the gap
-- this may leave shows on the roster.
create function public.decide_withdrawal(target_withdrawal bigint, remove boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	request public.roster_withdrawals;
	own_staff public.staff;
	event_name text;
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
		decided_at = now(),
		decided_by = private.current_member_id()
	where id = target_withdrawal;

	if own_staff.member_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			own_staff.member_id,
			'events',
			case when remove then 'Je staat er niet meer in' else 'Je blijft ingedeeld' end,
			private.dutch_time_span(request.starts_at, request.ends_at) || ' · ' || event_name,
			private.my_blocks_url(own_staff.event_id)
		);
	end if;
end;
$$;

-- RPC for the event team: plans someone from the staff into a block ("Inplannen"), in every phase, as long as the
-- block has not started and is not full. They get a notification and count as coming that day.
create function public.assign_to_block(target_block bigint, target_staff bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	block public.blocks;
	own_staff public.staff;
	convention public.conventions;
	event_name text;
	taken integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'assign_to_block: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select * into own_staff from public.staff where id = target_staff;

	if block.id is null or own_staff.id is null or not exists (
		select 1 from public.convention_days as day where day.id = block.day_id and day.event_id = own_staff.event_id
	) then
		raise exception 'assign_to_block: no such block or staff on this con' using errcode = 'no_data_found';
	end if;

	select name into event_name from public.events where id = own_staff.event_id for update;
	select * into convention from public.conventions where event_id = own_staff.event_id;

	if block.starts_at <= now() then
		raise exception 'assign_to_block: the block has started' using errcode = 'check_violation';
	end if;

	select count(*) into taken from public.roster_entries where block_id = target_block;

	if taken >= convention.max_per_block then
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

-- RPC for someone on the staff on a con day: scans a member card by the code behind its QR (card_token). The same card
-- counts once per con day; a second scan that day shows the card without counting again. A banned member's scan
-- counts as well (decided on 20 November); the answer only says that they are banned. Returns the card, whether this
-- scan counted, how many visits the member has now, and how many cards were scanned that day.
create function public.scan_member_card(target_event bigint, card uuid)
returns table (
	is_counted boolean,
	visits integer,
	scanned_today integer,
	name text,
	handle text,
	avatar_url text,
	favourite_anime text,
	rank public.member_rank,
	card_photo public.card_photo,
	is_banned boolean,
	banned_since date
)
language plpgsql
security definer
set search_path = ''
as $$
declare
	today public.convention_days;
	member public.members;
	counted_id bigint;
begin
	if not private.is_con_staff(target_event) then
		raise exception 'scan_member_card: only the con''s staff scans' using errcode = 'insufficient_privilege';
	end if;

	select * into today
	from public.convention_days
	where event_id = target_event and day = (now() at time zone 'Europe/Amsterdam')::date;

	if today.id is null then
		raise exception 'scan_member_card: the con is not today' using errcode = 'check_violation';
	end if;

	select * into member from public.members where card_token = card;

	if member.id is null then
		raise exception 'scan_member_card: unknown card' using errcode = 'no_data_found';
	end if;

	insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
	values (
		target_event,
		today.id,
		member.id,
		private.current_member_id(),
		not exists (select 1 from public.scans where scans.member_id = member.id)
	)
	on conflict (day_id, member_id) do nothing
	returning id into counted_id;

	return query
	select
		counted_id is not null,
		(select count(*)::integer from public.scans where scans.member_id = member.id),
		(select count(*)::integer from public.scans where scans.day_id = today.id),
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.discord_avatar_url,
		member.favourite_anime,
		member.rank,
		member.card_photo,
		private.is_banned(member.id),
		private.banned_since(member.id);
end;
$$;

-- RPC: the cards scanned per hour (Dutch time) on each day of a con, for "Drukste uren". SECURITY INVOKER: the scans
-- policy decides who sees them (the event team and the con's staff).
create function public.scans_per_hour(target_event bigint)
returns table (day date, hour integer, scans integer)
language sql
stable
set search_path = ''
as $$
	select
		(scan.scanned_at at time zone 'Europe/Amsterdam')::date,
		extract(hour from scan.scanned_at at time zone 'Europe/Amsterdam')::integer,
		count(*)::integer
	from public.scans as scan
	where scan.event_id = target_event
	group by 1, 2
	order by 1, 2;
$$;

-- RPC: the names and photos of a con's staff, for its Staff tab and roster. A member may not read the members table
-- (only Leden may), so this gives exactly the staff of a con the caller may see: as the event team or as staff.
create function public.con_staff(target_event bigint)
returns table (staff_id bigint, member_id bigint, name text, handle text, avatar_url text, rank public.member_rank)
language sql
stable
security definer
set search_path = ''
as $$
	select staff.id, member.id, coalesce(member.display_name, member.discord_name, staff.name), member.discord_handle,
		member.discord_avatar_url, member.rank
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.event_id = target_event and private.can_see_con(target_event)
	order by staff.created_at, staff.id;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.is_con_staff(bigint),
	private.can_see_con(bigint),
	private.dutch_time_span(timestamptz, timestamptz),
	private.is_banned(bigint),
	private.banned_since(bigint),
	private.my_blocks_url(bigint),
	private.create_convention_settings(),
	private.notify_new_staff(),
	public.roster_phase(bigint),
	public.generate_blocks(bigint),
	public.choose_blocks(bigint, boolean, bigint[]),
	public.request_withdrawal(bigint[], text),
	public.decide_withdrawal(bigint, boolean),
	public.assign_to_block(bigint, bigint),
	public.scan_member_card(bigint, uuid),
	public.scans_per_hour(bigint),
	public.con_staff(bigint)
from public, anon, authenticated, service_role;

-- Policies run as the signed-in user, so the helpers they call must be executable by authenticated.
grant execute on function private.is_con_staff(bigint), private.can_see_con(bigint) to authenticated;

grant execute on function
	public.roster_phase(bigint),
	public.generate_blocks(bigint),
	public.choose_blocks(bigint, boolean, bigint[]),
	public.request_withdrawal(bigint[], text),
	public.decide_withdrawal(bigint, boolean),
	public.assign_to_block(bigint, bigint),
	public.scan_member_card(bigint, uuid),
	public.scans_per_hour(bigint),
	public.con_staff(bigint)
to authenticated;
