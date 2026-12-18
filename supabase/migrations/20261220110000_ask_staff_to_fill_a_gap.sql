-- The event team asks several people on the staff at once whether they can fill an open place in the roster. Whoever
-- says yes first stands in it, and the others hear that it is arranged.
--
-- - shift_asks: an ask about one block, with how many were asked, and who filled it when. A block has one open ask at a
--   time; asking more people adds them to it. It says who stands there, so the staff does not read it while the event
--   team deals the roster out again.
-- - shift_ask_answers: who was asked, what they answered, and whether they have seen that someone else was first. The
--   event team reads every answer, someone on the staff only their own.
-- - public.ask_staff(): asks people about a block, and tells them.
-- - public.answer_ask(): says yes or no. The con is locked meanwhile, so of two who say yes at once one is first.
-- - private.close_filled_ask(): closes the ask once the block has enough people, also when someone was planned in or
--   joined by themselves, and tells who had not answered yet.

create table public.shift_asks (
	id bigint generated always as identity primary key,
	block_id bigint not null references public.blocks (id) on delete cascade,
	asked_by bigint references public.members (id) on delete set null,
	asked_at timestamptz not null default now(),
	asked_count integer not null check (asked_count > 0),
	filled_by bigint references public.staff (id) on delete set null,
	filled_at timestamptz
);

create unique index shift_asks_one_open_per_block on public.shift_asks (block_id) where filled_at is null;
create index shift_asks_block_id_idx on public.shift_asks (block_id);

create table public.shift_ask_answers (
	ask_id bigint not null references public.shift_asks (id) on delete cascade,
	staff_id bigint not null references public.staff (id) on delete cascade,
	can_help boolean,
	answered_at timestamptz,
	read_at timestamptz,
	primary key (ask_id, staff_id)
);

create index shift_ask_answers_staff_id_idx on public.shift_ask_answers (staff_id);

alter table public.shift_asks enable row level security;
alter table public.shift_ask_answers enable row level security;
revoke all on public.shift_asks, public.shift_ask_answers from anon, authenticated;
grant select on public.shift_asks, public.shift_ask_answers to authenticated;
grant update (read_at) on public.shift_ask_answers to authenticated;

create policy "The event team reads every answer, the staff their own" on public.shift_ask_answers
	for select to authenticated
	using (
		(select private.access_level('events')) = 'edit'
		or exists (
			select 1 from public.staff
			where staff.id = shift_ask_answers.staff_id and staff.member_id = (select private.current_member_id())
		)
	);

create policy "Who was asked marks the outcome as seen" on public.shift_ask_answers
	for update to authenticated
	using (
		exists (
			select 1 from public.staff
			where staff.id = shift_ask_answers.staff_id and staff.member_id = (select private.current_member_id())
		)
	);

create policy "The event team and who was asked read the ask" on public.shift_asks
	for select to authenticated
	using (
		(select private.access_level('events')) = 'edit'
		or exists (
			select 1 from public.shift_ask_answers as answer
			join public.staff on staff.id = answer.staff_id
			where answer.ask_id = shift_asks.id
				and staff.member_id = (select private.current_member_id())
				and not (select private.is_roster_hidden(staff.event_id))
		)
	);

-- What someone is asked, or does, about a block in words: it makes their shift longer ("tot 16:00 blijven"), starts it
-- earlier ("al om 12:00 beginnen"), or stands on its own ("14:00 – 16:00 op de stand staan").
create function private.describe_shift_change(target_staff bigint, target_block bigint)
returns text
language sql
stable
set search_path = ''
as $$
	select case
		when exists (
			select 1 from public.roster_entries as entry join public.blocks as own on own.id = entry.block_id
			where entry.staff_id = target_staff and own.ends_at = block.starts_at
		) then 'tot ' || private.format_clock_time(block.ends_at) || ' blijven'
		when exists (
			select 1 from public.roster_entries as entry join public.blocks as own on own.id = entry.block_id
			where entry.staff_id = target_staff and own.starts_at = block.ends_at
		) then 'al om ' || private.format_clock_time(block.starts_at) || ' beginnen'
		else private.format_clock_time(block.starts_at) || ' – ' || private.format_clock_time(block.ends_at) || ' op de stand staan'
	end
	from public.blocks as block
	where block.id = target_block;
$$;

revoke all on function private.describe_shift_change(bigint, bigint) from public, anon, authenticated, service_role;

create function public.ask_staff(target_block bigint, target_staff bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	block public.blocks;
	event public.events;
	most_per_block integer;
	open_ask_id bigint;
	new_staff bigint[];
	day_word text;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'ask_staff: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select con.* into event
	from public.con_edition_days as con_day join public.events as con on con.id = con_day.event_id
	where con_day.id = block.day_id
	for update of con;

	if event.id is null or event.status <> 'published' or private.is_roster_hidden(event.id) then
		raise exception 'ask_staff: there is no roster to ask about' using errcode = 'check_violation';
	end if;

	if block.starts_at <= now() then
		raise exception 'ask_staff: the block has started' using errcode = 'check_violation';
	end if;

	select max_per_block into most_per_block from public.con_editions where event_id = event.id;

	if (select count(*) from public.roster_entries where block_id = target_block) >= most_per_block then
		raise exception 'ask_staff: the block is full' using errcode = 'check_violation';
	end if;

	select id into open_ask_id from public.shift_asks where block_id = target_block and filled_at is null;

	-- Only who can answer in the dashboard, can come that day, does not stand there yet and was not asked before.
	select coalesce(array_agg(staff.id), '{}') into new_staff
	from public.staff
	where staff.event_id = event.id
		and staff.id = any (target_staff)
		and staff.member_id is not null
		and not exists (select 1 from public.staff_days where staff_id = staff.id and day_id = block.day_id and not can_come)
		and not exists (select 1 from public.roster_entries where staff_id = staff.id and block_id = target_block)
		and not exists (select 1 from public.shift_ask_answers where staff_id = staff.id and ask_id = open_ask_id);

	if cardinality(new_staff) = 0 then
		raise exception 'ask_staff: nobody to ask' using errcode = 'no_data_found';
	end if;

	if open_ask_id is null then
		insert into public.shift_asks (block_id, asked_by, asked_count)
		values (target_block, private.current_member_id(), cardinality(new_staff))
		returning id into open_ask_id;
	else
		update public.shift_asks set asked_count = asked_count + cardinality(new_staff) where id = open_ask_id;
	end if;

	insert into public.shift_ask_answers (ask_id, staff_id)
	select open_ask_id, asked.staff_id from unnest(new_staff) as asked (staff_id);

	day_word := case
		when (block.starts_at at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date then 'vandaag'
		else split_part(private.dutch_time_span(block.starts_at, block.ends_at), ' ', 1)
	end;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Kun je ' || day_word || ' ' || private.describe_shift_change(staff.id, target_block) || '?',
		event.name || ' · Wie het eerst ja zegt, staat erin.',
		'/dashboard/'
	from public.staff
	where staff.id = any (new_staff);

	return cardinality(new_staff);
end;
$$;

create function public.answer_ask(target_ask bigint, can_help boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_staff public.staff;
	ask public.shift_asks;
	block public.blocks;
	event public.events;
	most_per_block integer;
	own_name text;
	change text;
begin
	select staff.* into own_staff
	from public.shift_ask_answers as answer
	join public.staff on staff.id = answer.staff_id and staff.member_id = private.current_member_id()
	where answer.ask_id = target_ask;

	if own_staff.id is null then
		raise exception 'answer_ask: nobody asked you this' using errcode = 'insufficient_privilege';
	end if;

	if private.is_roster_hidden(own_staff.event_id) then
		raise exception 'answer_ask: there is no roster to join' using errcode = 'check_violation';
	end if;

	select * into event from public.events where id = own_staff.event_id for update;
	select * into ask from public.shift_asks where id = target_ask;
	select * into block from public.blocks where id = ask.block_id;

	-- The place is filled: there is nothing left to say yes or no to. The event team may have put them there meanwhile.
	if ask.filled_at is not null then
		return exists (select 1 from public.roster_entries as entry where entry.block_id = ask.block_id and entry.staff_id = own_staff.id);
	end if;

	if block.starts_at <= now() then
		raise exception 'answer_ask: the block has started' using errcode = 'check_violation';
	end if;

	update public.shift_ask_answers as answer
	set can_help = answer_ask.can_help, answered_at = now()
	where answer.ask_id = target_ask and answer.staff_id = own_staff.id;

	select split_part(coalesce(display_name, discord_name), ' ', 1) into own_name from public.members where id = own_staff.member_id;

	if not can_help then
		if ask.asked_by is not null and not exists (
			select 1 from public.shift_ask_answers as answer
			where answer.ask_id = target_ask and answer.can_help is distinct from false
		) then
			insert into public.notifications (member_id, kind, title, body, href)
			values (ask.asked_by, 'events', 'Niemand die je vroeg kan', private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event.name,
				'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster');
		end if;

		return false;
	end if;

	select max_per_block into most_per_block from public.con_editions where event_id = event.id;

	if (select count(*) from public.roster_entries where block_id = block.id) >= most_per_block then
		raise exception 'answer_ask: the block is full' using errcode = 'check_violation';
	end if;

	change := private.describe_shift_change(own_staff.id, block.id);

	-- close_filled_ask() closes the ask and tells the others.
	insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff.id) on conflict do nothing;
	insert into public.staff_days (staff_id, day_id, can_come) values (own_staff.id, block.day_id, true)
	on conflict (staff_id, day_id) do update set can_come = true;

	if ask.asked_by is not null and ask.asked_by <> own_staff.member_id then
		insert into public.notifications (member_id, kind, title, body, href)
		values (ask.asked_by, 'events', own_name || ' kan ' || change, private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster');
	end if;

	return true;
end;
$$;

create function private.close_filled_ask()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	open_ask_id bigint;
	block public.blocks;
	con_event_id bigint;
	con_name text;
	least_per_block integer;
	new_name text;
begin
	select id into open_ask_id from public.shift_asks where block_id = new.block_id and filled_at is null;

	if open_ask_id is null then
		return null;
	end if;

	select * into block from public.blocks where id = new.block_id;
	select edition.min_per_block, event.id, event.name into least_per_block, con_event_id, con_name
	from public.con_edition_days as con_day
	join public.con_editions as edition on edition.event_id = con_day.event_id
	join public.events as event on event.id = con_day.event_id
	where con_day.id = block.day_id;

	if (select count(*) from public.roster_entries where block_id = new.block_id) < least_per_block then
		return null;
	end if;

	update public.shift_asks set filled_by = new.staff_id, filled_at = now() where id = open_ask_id;

	-- A roster that is dealt out again tells nobody who stands where.
	if private.is_roster_hidden(con_event_id) then
		return null;
	end if;

	select split_part(coalesce(member.display_name, member.discord_name, staff.name), ' ', 1) into new_name
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.id = new.staff_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Al geregeld: ' || new_name || ' staat er ' || private.format_clock_time(block.starts_at) || ' – ' || private.format_clock_time(block.ends_at),
		'Je hoeft niets te doen. · ' || con_name,
		'/dashboard/'
	from public.shift_ask_answers as answer
	join public.staff on staff.id = answer.staff_id
	where answer.ask_id = open_ask_id
		and answer.can_help is null
		and staff.member_id is not null
		-- Who was planned in meanwhile stands there too, so for them it is not arranged without them.
		and not exists (select 1 from public.roster_entries as entry where entry.block_id = new.block_id and entry.staff_id = answer.staff_id);

	return null;
end;
$$;

create trigger close_filled_ask
	after insert on public.roster_entries
	for each row execute function private.close_filled_ask();

revoke all on function public.ask_staff(bigint, bigint[]) from public, anon, authenticated, service_role;
revoke all on function public.answer_ask(bigint, boolean) from public, anon, authenticated, service_role;
revoke all on function private.close_filled_ask() from public, anon, authenticated, service_role;
grant execute on function public.ask_staff(bigint, bigint[]) to authenticated;
grant execute on function public.answer_ask(bigint, boolean) to authenticated;
