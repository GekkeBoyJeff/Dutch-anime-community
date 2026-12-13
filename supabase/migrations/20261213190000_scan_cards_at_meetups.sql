-- "Kaart scannen" counts members' cards at a meetup too, not only at the stand of a con: on the day of a published
-- meetup each visitor counts once, as at a con. An online event stays out: nobody stands in front of a scanner with
-- their card there.
--
-- - scans.scanned_on: the day of a scan, for every kind of event, is the date in the Netherlands of scanned_at, worked
--   out by the database itself (a generated column), so it can never disagree with the moment. The one rule "a card
--   counts at most once per member per day of an event" is the unique key (event_id, scanned_on, member_id), for a con
--   and a meetup alike; it replaces the key per con day. day_id stays the link to a con's day (Start counts a con day's
--   scans by it, and removing a day removes its scans) and is empty at a meetup, which has no days of its own.
-- - private.can_scan(): at a con as before, on one of its days, for whoever may use Apps and the con's own staff; at a
--   meetup from the day it starts to the day it ends, Dutch time, for whoever may use Apps and the event team (edit
--   access to Evenementen), who run a meetup as the staff run a con. Both only once published.
-- - private.count_visit(): links a con's scan to today's day of the con and leaves a meetup's without one; a visitor
--   counted at the event before is not counted again, as before.
-- - card_scan gives the day of a scan as scanned_on instead of day_id, and con_scans() becomes event_scans(), named
--   after what it lists now, with scanned_on in place of day_id: the scanner finds today's visitors the same way at a
--   con and at a meetup.
-- - scan_member_card() and scan_member(): only the text of their refusal changes, to the new rule.
--
-- What else reads scans stays as it is: the policy (the event team and a con's staff read them, a member their own), the
-- visits on a member's card (every scan, so a meetup now counts as a visit too), the survey after a con, the counts of
-- "Na afloop" and the thank-you post (both per event), and stand_visits(), the "standbezoeken" of a con that is over: a
-- meetup has no stand.


-- ---------------------------------------------------------------------------------------------------
-- 1. The day of a scan, and once per member per day
-- ---------------------------------------------------------------------------------------------------

-- at time zone with a named zone is immutable, so a stored generated column may use it. Every scan made so far gets the
-- date of its own scanned_at, which is the con day it points at: count_visit() wrote both at the same moment.
alter table public.scans
	add column scanned_on date not null generated always as ((scanned_at at time zone 'Europe/Amsterdam')::date) stored;

alter table public.scans alter column day_id drop not null;

alter table public.scans drop constraint scans_day_id_member_id_key;

alter table public.scans
	add constraint scans_event_id_scanned_on_member_id_key unique (event_id, scanned_on, member_id);

-- The key per con day was also the index on day_id, by which Start counts a con day's scans and removing a day finds
-- its scans.
create index scans_day_id_idx on public.scans (day_id);


-- ---------------------------------------------------------------------------------------------------
-- 2. What a scan answers
-- ---------------------------------------------------------------------------------------------------

-- The day the visitor was counted, in place of the con day, which a meetup does not have. count_visit() fills the type
-- by position, so the attribute keeps its place.
alter type public.card_scan rename attribute day_id to scanned_on;
alter type public.card_scan alter attribute scanned_on type date;


-- ---------------------------------------------------------------------------------------------------
-- 3. Who may scan where, and counting a visit
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member may scan at an event now: at a published con on one of its days, for whoever may use
-- Apps or is on the con's staff; at a published meetup from the day it starts to the day it ends (its start without an
-- end), for whoever may use Apps or plans events. At nothing else.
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
					and exists (
						select 1
						from public.con_edition_days as con_day
						where con_day.event_id = event.id
							and con_day.day = (now() at time zone 'Europe/Amsterdam')::date
					)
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

-- The one writer of scans: counts a visitor once per event, and says when they were counted. A con's scan points at
-- today's day of the con; a meetup's has none. The unique key per event and day keeps two scanners who count the same
-- card at the same moment from counting it twice.
create or replace function private.count_visit(target_event bigint, visitor public.members, is_card_scan boolean)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	today date := (now() at time zone 'Europe/Amsterdam')::date;
	con_day_id bigint;
	counted public.scans;
	is_new boolean := false;
	answer public.card_scan;
begin
	select id into con_day_id
	from public.con_edition_days
	where event_id = target_event and day = today;

	select * into counted
	from public.scans
	where scans.event_id = target_event and scans.member_id = visitor.id
	order by scans.scanned_at
	limit 1;

	if counted.id is null then
		insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
		values (
			target_event,
			con_day_id,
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


-- ---------------------------------------------------------------------------------------------------
-- 4. The scanner's functions
-- ---------------------------------------------------------------------------------------------------

-- As in change_card_scanning: counts a visitor by the code behind their card's QR.
create or replace function public.scan_member_card(target_event bigint, card uuid)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member_card: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where card_token = card;

	if visitor.id is null then
		raise exception 'scan_member_card: unknown card' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, true);
end;
$$;

-- As in change_card_scanning: counts a visitor found by their username.
create or replace function public.scan_member(target_event bigint, target_member bigint)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where id = target_member and auth_user_id is not null;

	if visitor.id is null then
		raise exception 'scan_member: unknown member' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, false);
end;
$$;

-- A con's scans are an event's scans now: con_scans() goes, event_scans() takes its place with the day of each scan.
drop function public.con_scans(bigint);

-- The event's scans, newest first, with the day of each and the visitor's name, handle and card photo, for "Vandaag".
-- Refuses (42501) whoever may not scan there, so the scanner can say so instead of showing an empty day.
create function public.event_scans(target_event bigint)
returns table (member_id bigint, scanned_on date, scanned_at timestamptz, name text, handle text, photo_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.can_scan(target_event) then
		raise exception 'event_scans: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	return query
	select
		scan.member_id,
		scan.scanned_on,
		scan.scanned_at,
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url
	from public.scans as scan
	join public.members as member on member.id = scan.member_id
	where scan.event_id = target_event
	order by scan.scanned_at desc, scan.id desc;
end;
$$;

revoke all on function public.event_scans(bigint) from public, anon, authenticated, service_role;
grant execute on function public.event_scans(bigint) to authenticated;
