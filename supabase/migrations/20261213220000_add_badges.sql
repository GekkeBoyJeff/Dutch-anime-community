-- Badges: a member gets one for every con where their card was scanned at the DAC stand, a round stamp with the short
-- name of the con's convention ("DCC", "HMIA"), and sees the next con where they can get one ("Volgende kans").
--
-- 1. conventions.short_name, required: the short name a badge shows, typed by Cons under "Afkorting". Initials alone
--    would give Abunai and AnimeCon the same "A", so it is a field of its own. Every convention there is gets one from
--    its name: the first letters of its words in capitals ("Dutch Comic Con" is "DCC", "Heroes Made in Asia" is
--    "HMIA"), or the name itself when it is one word ("AnimeCon"); Cons can change it afterwards.
-- 2. my_badges(): the signed-in member's badges, one per con where a scan of theirs exists. Only a con counts: a meetup
--    counts visits too, but has no convention and no badge. A scan loses its member after two years (the cleaning of
--    old personal data), and its badge goes with it.
-- 3. my_next_con(): the first published con that is not over and where the signed-in member has no badge yet.
--
-- A member may not read conventions (only Cons, the event team and an edition's staff), so both functions run as their
-- owner and give only what a badge shows; nothing here is for anon.


-- ---------------------------------------------------------------------------------------------------
-- 1. The short name of a convention
-- ---------------------------------------------------------------------------------------------------

-- At most 12 characters, so it fits inside the stamp.
alter table public.conventions
	add column short_name text check (char_length(trim(short_name)) between 1 and 12);

-- The words of the name are its runs of letters and digits, so "Comic-Con" is two words and "Abunai!" one. A name
-- without any letter or digit keeps its own first characters.
update public.conventions as convention
set short_name = coalesce(
	(
		select case
			when count(*) > 1 then left(upper(string_agg(left(part.word, 1), '' order by part.position)), 12)
			else left(min(part.word), 12)
		end
		from regexp_split_to_table(convention.name, '[^[:alnum:]]+') with ordinality as part (word, position)
		where part.word <> ''
	),
	left(trim(convention.name), 12)
);

alter table public.conventions alter column short_name set not null;

-- Cons with edit access types it in "Nieuwe conventie" and "Aanpassen" (the policies on conventions); select already
-- covers every column.
grant insert (short_name), update (short_name) on public.conventions to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The member's badges
-- ---------------------------------------------------------------------------------------------------

-- One row per con where the signed-in member's card was scanned, newest first: the con, its convention's name and short
-- name, and the Dutch day of the first scan there. A con without a convention gives its own name for both.
create function public.my_badges()
returns table (event_id bigint, event_name text, convention_name text, short_name text, scanned_on date)
language sql
stable
security definer
set search_path = ''
as $$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		min(scan.scanned_on)
	from public.scans as scan
	join public.events as event on event.id = scan.event_id
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where scan.member_id = (select private.current_member_id())
		and event.kind = 'con'
	group by event.id, convention.id
	order by min(scan.scanned_on) desc, event.id desc;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. The next chance
-- ---------------------------------------------------------------------------------------------------

-- The first published con by its start that has not ended (one that is on today counts) and where the signed-in
-- member was not scanned yet, with its convention's name and short name as in my_badges(), its start, its end (its
-- start when it has none) and its place, which a published event always has. No row when there is none.
create function public.my_next_con()
returns table (
	event_id bigint,
	event_name text,
	convention_name text,
	short_name text,
	starts_at timestamptz,
	ends_at timestamptz,
	place text
)
language sql
stable
security definer
set search_path = ''
as $$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		event.starts_at,
		coalesce(event.ends_at, event.starts_at),
		event.place
	from public.events as event
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where event.kind = 'con'
		and event.status = 'published'
		and coalesce(event.ends_at, event.starts_at) >= now()
		and not exists (
			select 1
			from public.scans as scan
			where scan.event_id = event.id and scan.member_id = (select private.current_member_id())
		)
	order by event.starts_at, event.id
	limit 1;
$$;

revoke all on function public.my_badges(), public.my_next_con() from public, anon, authenticated, service_role;
grant execute on function public.my_badges(), public.my_next_con() to authenticated;
