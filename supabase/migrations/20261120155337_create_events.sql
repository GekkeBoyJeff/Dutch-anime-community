-- Evenementen in the dashboard: the events DAC plans (an evening online in Discord, a meetup somewhere in the
-- country, a con), their programme, and who signs up for them. A con exists here as a kind of event; its own
-- planning (days, staff, roster, scans) is a later migration.
--
-- Who may do what follows the access per module from the first migration: everyone signed in reads the published
-- events and signs up; whoever has edit access to Evenementen (event manager, (trial) yakuza, head yakuza, oyabun,
-- editor) plans, changes and deletes them and sees the concepts. Nothing here is for anon (not signed in).
--
-- Signing up and cancelling are SQL functions instead of plain inserts, because they must count the free spots and
-- move the waiting list in one go, with the event locked, so two people can never take the last spot together.


-- ---------------------------------------------------------------------------------------------------
-- 1. Types and tables
-- ---------------------------------------------------------------------------------------------------

-- What kind of event it is: online (in Discord, at a time), a meetup (somewhere in the country) or a con (the DAC
-- stand, several days). It is fixed once the event exists: there is no column grant to change it.
create type public.event_kind as enum ('online', 'meetup', 'con');

-- A concept is still being planned and only the event team sees it; a published event is in the agenda.
create type public.event_status as enum ('concept', 'published');

-- A signup has a spot, or waits on the waiting list for one. Its place on the list follows from when it signed up.
create type public.signup_status as enum ('signed_up', 'waitlist');

create table public.events (
	id bigint generated always as identity primary key,
	-- The last part of the event's address on the site, /events/<slug>. Fixed once made, so a shared link keeps working.
	slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
	kind public.event_kind not null,
	status public.event_status not null default 'concept',
	-- The photo's path in the Storage bucket event-photos. An online event without one shows Amelia instead.
	photo_path text,
	name text not null check (char_length(name) between 1 and 100),
	-- One line for lists, the agenda and Start.
	short_description text check (char_length(short_description) <= 120),
	-- The text on the event's page.
	description text check (char_length(description) <= 4000),
	starts_at timestamptz not null,
	ends_at timestamptz check (ends_at > starts_at),
	-- Where it is, as everyone sees it ("Den Haag", "Discord #bioscoop"). An exact address that only those who
	-- signed up may read is in event_addresses.
	place text check (char_length(place) between 1 and 200),
	-- "Elke week": one event that repeats weekly on the weekday of starts_at. You sign up once, not per week.
	is_weekly boolean not null default false,
	-- The number of spots, or null for no limit. When it is full, new signups go on the waiting list.
	signup_limit integer check (signup_limit between 1 and 10000),
	-- What it costs and how ("€ 3, aan de deur"), or null when it is free.
	contribution text check (char_length(contribution) between 1 and 200),
	-- Goed om te weten: what to bring, and for which ages it is.
	bring_along text check (char_length(bring_along) between 1 and 200),
	age_note text check (char_length(age_note) between 1 and 200),
	-- The member who made it, the contact person. Filled in by the default; kept when they delete their account.
	created_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	-- A published event must say where it is; a concept may still be without.
	check (status = 'concept' or place is not null)
);

create index events_starts_at_idx on public.events (starts_at);
create index events_created_by_idx on public.events (created_by);

alter table public.events enable row level security;

-- The exact address of an event, in its own table so RLS can hide it: only those who signed up (with a spot) and
-- those who plan events read it. An event without a row here has no address beyond its place.
create table public.event_addresses (
	event_id bigint primary key references public.events (id) on delete cascade,
	address text not null check (char_length(address) between 1 and 200)
);

alter table public.event_addresses enable row level security;

-- One part of an event's programme ("14:00 Codenames-tafel, host: Name Surname").
create table public.programme_items (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	-- The time of day it starts. The programme is shown in this order.
	starts_at time not null,
	-- How long it takes, in minutes, when that is known.
	duration_minutes integer check (duration_minutes between 5 and 1440),
	title text not null check (char_length(title) between 1 and 100),
	-- A short line under the title ("Zaal 4").
	note text check (char_length(note) between 1 and 100),
	-- Someone from the community who runs this part, or nobody.
	host_member_id bigint references public.members (id) on delete set null
);

create index programme_items_event_id_idx on public.programme_items (event_id, starts_at);
create index programme_items_host_member_id_idx on public.programme_items (host_member_id);

alter table public.programme_items enable row level security;

-- Who signed up for which event: with a spot, or on the waiting list. Only sign_up(), cancel_signup() and the
-- functions below write here, so the count of spots is always checked with the event locked.
create table public.signups (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	member_id bigint not null references public.members (id) on delete cascade,
	status public.signup_status not null,
	-- When they signed up. It also orders the waiting list: who waits longest is first.
	created_at timestamptz not null default now(),
	unique (event_id, member_id)
);

create index signups_event_id_status_idx on public.signups (event_id, status, created_at);
create index signups_member_id_idx on public.signups (member_id);

alter table public.signups enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 2. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.events, public.event_addresses, public.programme_items, public.signups
from public, anon, authenticated, service_role;

-- events: a published event is for everyone signed in; a concept only for the event team (edit access).
create policy "Members read published events; the event team reads concepts"
on public.events for select
to authenticated
using (
	status = 'published'
	or (select private.access_level('events')) = 'edit'
);

create policy "The event team plans events"
on public.events for insert
to authenticated
with check ((select private.access_level('events')) = 'edit');

create policy "The event team changes events"
on public.events for update
to authenticated
using ((select private.access_level('events')) = 'edit')
with check ((select private.access_level('events')) = 'edit');

-- No delete grant: deleting goes through delete_event(), which first tells everyone who signed up.
-- kind and slug are not in the update grant, so they stay as they were made.
grant select on public.events to authenticated;
grant insert (
	slug, kind, status, photo_path, name, short_description, description, starts_at, ends_at, place, is_weekly,
	signup_limit, contribution, bring_along, age_note
) on public.events to authenticated;
grant update (
	status, photo_path, name, short_description, description, starts_at, ends_at, place, is_weekly, signup_limit,
	contribution, bring_along, age_note
) on public.events to authenticated;

-- event_addresses: the address is for who has a spot (not the waiting list) and for the event team.
create policy "Signed-up members and the event team read the address"
on public.event_addresses for select
to authenticated
using (
	(select private.access_level('events')) = 'edit'
	or exists (
		select 1
		from public.signups as signup
		where signup.event_id = event_addresses.event_id
			and signup.member_id = (select private.current_member_id())
			and signup.status = 'signed_up'
	)
);

create policy "The event team adds an address"
on public.event_addresses for insert
to authenticated
with check ((select private.access_level('events')) = 'edit');

create policy "The event team changes an address"
on public.event_addresses for update
to authenticated
using ((select private.access_level('events')) = 'edit')
with check ((select private.access_level('events')) = 'edit');

create policy "The event team removes an address"
on public.event_addresses for delete
to authenticated
using ((select private.access_level('events')) = 'edit');

grant select, delete on public.event_addresses to authenticated;
grant insert (event_id, address), update (address) on public.event_addresses to authenticated;

-- programme_items: readable with the event (the events policy decides, through the subquery); written by the team.
create policy "Members read the programme of the events they see"
on public.programme_items for select
to authenticated
using (exists (select 1 from public.events as event where event.id = programme_items.event_id));

create policy "The event team adds programme parts"
on public.programme_items for insert
to authenticated
with check ((select private.access_level('events')) = 'edit');

create policy "The event team changes programme parts"
on public.programme_items for update
to authenticated
using ((select private.access_level('events')) = 'edit')
with check ((select private.access_level('events')) = 'edit');

create policy "The event team removes programme parts"
on public.programme_items for delete
to authenticated
using ((select private.access_level('events')) = 'edit');

grant select, delete on public.programme_items to authenticated;
grant insert (event_id, starts_at, duration_minutes, title, note, host_member_id),
	update (starts_at, duration_minutes, title, note, host_member_id)
on public.programme_items to authenticated;

-- signups: who comes is visible to everyone who sees the event, as on the event's page ("en 9 anderen"). A row
-- holds only who and when, never the address. Nobody writes it directly: only the functions below do.
create policy "Members read the signups of the events they see"
on public.signups for select
to authenticated
using (exists (select 1 from public.events as event where event.id = signups.event_id));

grant select on public.signups to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 3. Moving the waiting list, and telling people
-- ---------------------------------------------------------------------------------------------------

-- The address of an event's detail page in the dashboard, for the link in a notification.
create function private.event_page_url(target_event bigint)
returns text
language sql
immutable
set search_path = ''
as $$
	select '/dashboard/evenementen/evenement/?id=' || target_event;
$$;

-- Adds one notification for everyone on an event's list (with a spot and on the waiting list). The Edge Function
-- send-push turns each into a push (migration send_push).
create function private.notify_signups(target_event bigint, title text, body text)
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href)
	select signup.member_id, 'events', title, body, private.event_page_url(target_event)
	from public.signups as signup
	where signup.event_id = target_event;
$$;

-- Gives free spots to the waiting list: as long as the event has room, the one who waits longest gets a spot and a
-- notification (decision V26: the spot goes to them at once, there is no time to claim it). Returns the name of the
-- first who got a spot, or null. The caller must hold the event's row lock, so no sign-up slips in between.
create function private.fill_open_spots(target_event bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	taken integer;
	next_signup public.signups;
	first_name text;
begin
	select * into event from public.events where id = target_event;

	loop
		select count(*) into taken from public.signups where event_id = target_event and status = 'signed_up';

		exit when event.signup_limit is not null and taken >= event.signup_limit;

		select * into next_signup
		from public.signups
		where event_id = target_event and status = 'waitlist'
		order by created_at, id
		limit 1;

		exit when next_signup.id is null;

		update public.signups set status = 'signed_up' where id = next_signup.id;

		insert into public.notifications (member_id, kind, title, body, href)
		values (
			next_signup.member_id,
			'waitlist',
			'Je hebt een plek bij ' || event.name,
			'Er kwam een plek vrij en die is nu van jou. Het adres staat op de pagina.',
			private.event_page_url(target_event)
		);

		if first_name is null then
			select coalesce(member.display_name, member.discord_name) into first_name
			from public.members as member
			where member.id = next_signup.member_id;
		end if;

		next_signup := null;
	end loop;

	return first_name;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. What the dashboard calls
-- ---------------------------------------------------------------------------------------------------

-- RPC: signs the signed-in member up for a published event. With a limit and no spot left, they go on the waiting
-- list. Returns their status. Signing up twice changes nothing. A banned member may sign up too (decided on
-- 20 November), so there is no check on bans.
--
-- SECURITY DEFINER because nobody may insert signups directly. The event row is locked (FOR UPDATE) while the
-- spots are counted: a second sign-up for the same event waits until this one is done, so the last spot can only
-- go to one of them.
create function public.sign_up(target_event bigint)
returns public.signup_status
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_member_id bigint := private.current_member_id();
	event public.events;
	existing public.signup_status;
	taken integer;
	new_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'sign_up: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published' for update;

	if event.id is null then
		raise exception 'sign_up: no such event' using errcode = 'no_data_found';
	end if;

	-- A weekly event never ends; any other event closes once it is over.
	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		raise exception 'sign_up: the event is over' using errcode = 'check_violation';
	end if;

	select status into existing from public.signups where event_id = target_event and member_id = own_member_id;

	if existing is not null then
		return existing;
	end if;

	select count(*) into taken from public.signups where event_id = target_event and status = 'signed_up';

	new_status := 'signed_up';
	if event.signup_limit is not null and taken >= event.signup_limit then
		new_status := 'waitlist';
	end if;

	insert into public.signups (event_id, member_id, status) values (target_event, own_member_id, new_status);
	return new_status;
end;
$$;

-- RPC: takes the signed-in member off an event, from a spot or from the waiting list. A spot goes at once to whoever
-- waits longest (V26), and the one who left is on no list. Returns the name of who got the spot, or null.
create function public.cancel_signup(target_event bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_member_id bigint := private.current_member_id();
	left_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'cancel_signup: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	delete from public.signups
	where event_id = target_event and member_id = own_member_id
	returning status into left_status;

	if left_status is distinct from 'signed_up' then
		return null;
	end if;

	return private.fill_open_spots(target_event);
end;
$$;

-- RPC for the event team: deletes an event after telling everyone on its list that it does not go ahead, with the
-- team's message when there is one. Returns how many were told. The photo in Storage is removed by the dashboard
-- through the Storage API (which checks the Storage policies below).
create function public.delete_event(target_event bigint, message text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'delete_event: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event for update;

	if event.id is null then
		raise exception 'delete_event: no such event' using errcode = 'no_data_found';
	end if;

	insert into public.notifications (member_id, kind, title, body)
	select
		signup.member_id,
		'events',
		event.name || ' gaat niet door',
		coalesce(nullif(trim(message), ''), 'Het evenement is verwijderd.')
	from public.signups as signup
	where signup.event_id = target_event;

	get diagnostics told = row_count;

	delete from public.events where id = target_event;
	return told;
end;
$$;

-- RPC: the names and photos of the people on one event: who signed up or waits, the hosts of its programme and who
-- made it. A member may not read the members table (only Leden may), but who comes and who hosts is part of the
-- event's page, so this function gives exactly those, and only for an event the caller may see.
create function public.event_people(target_event bigint)
returns table (member_id bigint, name text, avatar_url text, rank public.member_rank)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.current_member_id() is not null
		and exists (
			select 1
			from public.events as event
			where event.id = target_event
				and (event.status = 'published' or private.access_level('events') = 'edit')
		)
		and (
			member.id in (select signup.member_id from public.signups as signup where signup.event_id = target_event)
			or member.id in (
				select item.host_member_id from public.programme_items as item where item.event_id = target_event
			)
			or member.id = (select event.created_by from public.events as event where event.id = target_event)
		);
$$;

-- RPC for the event team: finds members by name or Discord handle, to pick the host of a programme part.
create function public.search_hosts(search text)
returns table (member_id bigint, name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.members as member
	where private.access_level('events') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. Triggers: publishing, changes, a new limit, a deleted account
-- ---------------------------------------------------------------------------------------------------

-- When an event is published, everyone gets a notification, except who published it and who switched event
-- notifications off under Jij › Meldingen. Nothing is posted in Discord (decided on 20 November).
create function private.notify_published_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select member.id, 'events', 'Nieuw: ' || new.name, new.short_description, private.event_page_url(new.id)
	from public.members as member
	where member.auth_user_id is not null
		and member.id is distinct from private.current_member_id()
		and not exists (
			select 1
			from public.notification_preferences as preference
			where preference.member_id = member.id and preference.kind = 'events' and not preference.push
		);
	return new;
end;
$$;

create trigger notify_published_event
after insert or update of status on public.events
for each row execute function private.notify_published_event();

-- When the date, time or place of a published event changes, everyone on its list gets a notification.
create function private.notify_changed_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status = 'published' and old.status = 'published' and (
		new.starts_at is distinct from old.starts_at
		or new.ends_at is distinct from old.ends_at
		or new.place is distinct from old.place
	) then
		perform private.notify_signups(new.id, new.name || ' is veranderd', 'De datum, de tijd of de plek is anders. Kijk op de pagina.');
	end if;
	return new;
end;
$$;

create trigger notify_changed_event
after update of starts_at, ends_at, place on public.events
for each row execute function private.notify_changed_event();

-- The same when the exact address of a published event changes.
create function private.notify_changed_address()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	event_name text;
begin
	select name into event_name from public.events where id = new.event_id and status = 'published';

	if event_name is not null and new.address is distinct from old.address then
		perform private.notify_signups(new.event_id, event_name || ' is veranderd', 'Het adres is anders. Kijk op de pagina.');
	end if;
	return new;
end;
$$;

create trigger notify_changed_address
after update of address on public.event_addresses
for each row execute function private.notify_changed_address();

-- When the limit goes up or away, the waiting list moves up at once. The update holds the event's row lock.
create function private.fill_spots_after_new_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.signup_limit is distinct from old.signup_limit then
		perform private.fill_open_spots(new.id);
	end if;
	return new;
end;
$$;

create trigger fill_spots_after_new_limit
after update of signup_limit on public.events
for each row execute function private.fill_spots_after_new_limit();

-- When a member's account goes (delete_my_account, or the Auth user is removed), their members row stays but is no
-- longer linked. Their signups go, and every spot they had passes to the waiting list, as when they cancel.
create function private.cancel_signups_of_deleted_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	freed_event bigint;
begin
	for freed_event in
		select signup.event_id from public.signups as signup where signup.member_id = new.id order by signup.event_id
	loop
		perform 1 from public.events where id = freed_event for update;
		delete from public.signups where event_id = freed_event and member_id = new.id;
		perform private.fill_open_spots(freed_event);
	end loop;
	return new;
end;
$$;

create trigger cancel_signups_of_deleted_account
after update of auth_user_id on public.members
for each row
when (old.auth_user_id is not null and new.auth_user_id is null)
execute function private.cancel_signups_of_deleted_account();


-- ---------------------------------------------------------------------------------------------------
-- 6. The reminder the day before
-- ---------------------------------------------------------------------------------------------------

-- Tells everyone with a spot that their event is tomorrow (Dutch time). A weekly event reminds on the day before
-- each week. Called once a day by pg_cron (below).
create function private.send_event_reminders()
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href)
	select
		signup.member_id,
		'reminders',
		'Morgen: ' || event.name,
		'Om ' || to_char(event.starts_at at time zone 'Europe/Amsterdam', 'HH24:MI') || coalesce(' · ' || event.place, ''),
		private.event_page_url(event.id)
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

create extension if not exists pg_cron;

-- Every day at 17:00 UTC (18:00 or 19:00 in the Netherlands).
select cron.schedule('event-reminders', '0 17 * * *', 'select private.send_event_reminders()');


-- ---------------------------------------------------------------------------------------------------
-- 7. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.event_page_url(bigint),
	private.notify_signups(bigint, text, text),
	private.fill_open_spots(bigint),
	private.notify_published_event(),
	private.notify_changed_event(),
	private.notify_changed_address(),
	private.fill_spots_after_new_limit(),
	private.cancel_signups_of_deleted_account(),
	private.send_event_reminders(),
	public.sign_up(bigint),
	public.cancel_signup(bigint),
	public.delete_event(bigint, text),
	public.event_people(bigint),
	public.search_hosts(text)
from public, anon, authenticated, service_role;

grant execute on function
	public.sign_up(bigint),
	public.cancel_signup(bigint),
	public.delete_event(bigint, text),
	public.event_people(bigint),
	public.search_hosts(text)
to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 8. Photos
-- ---------------------------------------------------------------------------------------------------

-- The event photos. The bucket is public, because the photo of a published event is on the public site and in
-- the agenda, served straight from Storage. Each file gets a random name (a UUID), so the photo of a concept cannot
-- be found without its path, and that path is only in the concept's row, which RLS keeps from everyone outside the
-- event team. Only the event team uploads, replaces and removes photos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- Replacing a file needs select as well as insert and update.
create policy "The event team reads event photos"
on storage.objects for select
to authenticated
using (bucket_id = 'event-photos' and (select private.access_level('events')) = 'edit');

create policy "The event team uploads event photos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'event-photos' and (select private.access_level('events')) = 'edit');

create policy "The event team replaces event photos"
on storage.objects for update
to authenticated
using (bucket_id = 'event-photos' and (select private.access_level('events')) = 'edit')
with check (bucket_id = 'event-photos' and (select private.access_level('events')) = 'edit');

create policy "The event team removes event photos"
on storage.objects for delete
to authenticated
using (bucket_id = 'event-photos' and (select private.access_level('events')) = 'edit');
