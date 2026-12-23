-- Opens "Kaart scannen" to everyone who may use Apps (stand-staff and higher, in "Beheer › Toegang"), on any day of a
-- con, beside the con's own staff; counts a visitor once per con instead of once per con day; and gives the scanner the
-- con's scans with names, a search for a visitor whose card will not scan, and counting a visitor found that way.
--
-- - private.can_scan(): the one rule for who may scan at a con now. "Apps: edit" in module_access decides, so Beheer's
--   table stays the one source for the Apps tile and the scanner; the con's own staff keep scanning, whatever their rank.
-- - public.card_scan: what a scan answers, one type for both ways of counting.
-- - private.count_visit(): the one writer of scans. A visitor counted at this con before (on an earlier day, or by
--   another scanner a moment ago) is not counted again; the answer says when they were. The unique key per day stays,
--   so two scanners counting one card at the same moment still count it once, and no existing scan is removed.
-- - scan_member_card() (by the card's code) and scan_member() (a visitor found by name) both count through it. Only a
--   scanned card shows whether the visitor is banned and their favourite anime: its code is secret, so the visitor is
--   there. A member's id is not, so counting by name answers no more than the search did, and a sweep through ids
--   learns nothing about anyone.
-- - con_scans(): the con's scans, newest first, with each visitor's name, handle and card photo, for "Vandaag".
-- - search_visitors(): members by their handle (what the card shows), for "Zoek op gebruikersnaam".

create function private.can_scan(target_event bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.events as event
		join public.convention_days as con_day on con_day.event_id = event.id
		where event.id = target_event
			and event.kind = 'con'
			and event.status = 'published'
			and con_day.day = (now() at time zone 'Europe/Amsterdam')::date
	)
	and (private.access_level('apps') = 'edit' or private.is_con_staff(target_event));
$$;

-- What a scan answers: whether this scan counted, the visitor, when and on which day they were counted at this con, and
-- what the scanner shows about them.
create type public.card_scan as (
	is_counted boolean,
	member_id bigint,
	day_id bigint,
	scanned_at timestamptz,
	visits integer,
	name text,
	handle text,
	photo_url text,
	favourite_anime text,
	rank public.member_rank,
	is_banned boolean,
	banned_since date
);

create function private.count_visit(target_event bigint, visitor public.members, is_card_scan boolean)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	today public.convention_days;
	counted public.scans;
	is_new boolean := false;
	answer public.card_scan;
begin
	select * into today
	from public.convention_days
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

drop function public.scan_member_card(bigint, uuid);

create function public.scan_member_card(target_event bigint, card uuid)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member_card: scanning is for whoever may use Apps or is on the con''s staff, on a day of the con'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where card_token = card;

	if visitor.id is null then
		raise exception 'scan_member_card: unknown card' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, true);
end;
$$;

create function public.scan_member(target_event bigint, target_member bigint)
returns public.card_scan
language plpgsql
security definer
set search_path = ''
as $$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member: scanning is for whoever may use Apps or is on the con''s staff, on a day of the con'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where id = target_member and auth_user_id is not null;

	if visitor.id is null then
		raise exception 'scan_member: unknown member' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, false);
end;
$$;

-- Refuses (42501) whoever may not scan at the con, so the scanner can say so instead of showing an empty day.
create function public.con_scans(target_event bigint)
returns table (member_id bigint, day_id bigint, scanned_at timestamptz, name text, handle text, photo_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.can_scan(target_event) then
		raise exception 'con_scans: scanning is for whoever may use Apps or is on the con''s staff, on a day of the con'
			using errcode = 'insufficient_privilege';
	end if;

	return query
	select
		scan.member_id,
		scan.day_id,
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

-- At most ten members with an account whose handle holds what was typed (two letters at least), with their name.
create function public.search_visitors(target_event bigint, search text)
returns table (member_id bigint, name text)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where private.can_scan(target_event)
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and member.discord_handle ilike '%' || trim(search) || '%'
	order by member.discord_handle
	limit 10;
$$;

revoke all on function private.can_scan(bigint), private.count_visit(bigint, public.members, boolean)
from public, anon, authenticated, service_role;
revoke all on function
	public.scan_member_card(bigint, uuid),
	public.scan_member(bigint, bigint),
	public.con_scans(bigint),
	public.search_visitors(bigint, text)
from public, anon, authenticated, service_role;

grant execute on function
	public.scan_member_card(bigint, uuid),
	public.scan_member(bigint, bigint),
	public.con_scans(bigint),
	public.search_visitors(bigint, text)
to authenticated;
