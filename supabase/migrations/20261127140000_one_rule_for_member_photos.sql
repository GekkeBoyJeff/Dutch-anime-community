-- Which photo of a member is shown outside the dashboard, decided in one place. Under "Jij › Gegevens" a member picks
-- the photo on their card, their Discord photo or Amelia, and the screen promises "Je foto blijft verborgen". Until now
-- every function that hands out a face made that choice itself, and who_goes() (who goes to an event, on the public
-- site) forgot it: it gave the Discord photo of someone who chose Amelia.
--
-- Now members.card_photo_url holds the photo their card and the site show: the Discord photo, or none when they chose
-- Amelia (or have no Discord photo). A face without a photo shows Amelia (Avatar and MemberCard in the code), so no
-- function or page decides it again. who_goes(), event_hosts(), team_members() and scan_member_card() return only that
-- photo; team_members() and scan_member_card() no longer return card_photo. The dashboard keeps showing the Discord
-- photo (discord_avatar_url): the team sees it on Discord anyway.
--
-- The faces in the picture of #general (block PictureSteps) had initials. A face without a photo now shows Amelia, so
-- the initials go from every stored version of every page.


-- ---------------------------------------------------------------------------------------------------
-- 1. The photo a member's card and the site show
-- ---------------------------------------------------------------------------------------------------

-- A generated column: Postgres works it out from card_photo and discord_avatar_url on every change, so it can never
-- disagree with the member's choice.
alter table public.members
	add column card_photo_url text generated always as (
		case when card_photo = 'discord' then discord_avatar_url end
	) stored;

grant select (card_photo_url) on public.members to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. Who goes to an event (public)
-- ---------------------------------------------------------------------------------------------------

-- As in show_who_goes, with the card photo instead of the Discord photo.
create or replace function public.who_goes(target_slugs text[])
returns table (
	slug text,
	starts_at timestamptz,
	going integer,
	places_left integer,
	face_names text[],
	face_photos text[]
)
language sql
stable
security definer
set search_path = ''
as $$
	select
		event.slug,
		event.starts_at,
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'signed_up'),
		case
			when event.signup_limit is null then null
			else greatest(
				event.signup_limit - (
					select count(*)::integer
					from public.signups as signup
					where signup.event_id = event.id and signup.status in ('signed_up', 'offered')
				),
				0
			)
		end,
		coalesce(faces.names, '{}'),
		coalesce(faces.photos, '{}')
	from public.events as event
	left join lateral (
		select
			array_agg(face.name order by face.signed_up_at) as names,
			array_agg(face.photo order by face.signed_up_at) as photos
		from (
			select
				split_part(coalesce(member.display_name, member.discord_name), ' ', 1) as name,
				member.card_photo_url as photo,
				signup.created_at as signed_up_at
			from public.signups as signup
			join public.members as member on member.id = signup.member_id
			where signup.event_id = event.id
				and signup.status = 'signed_up'
				and member.show_on_thank_you_wall
				and member.auth_user_id is not null
			order by signup.created_at
			limit 5
		) as face
	) as faces on true
	where event.slug = any (target_slugs) and event.status = 'published';
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. The hosts of events and the team (public)
-- ---------------------------------------------------------------------------------------------------

-- Their photo column changes name and meaning (photo_url, the card photo), so both are made again.
drop function public.event_hosts();
drop function public.team_members();

-- As in site_reads_events_and_team: the host of each published event, with the card photo.
create function public.event_hosts()
returns table (event_id bigint, name text, photo_url text, rank public.member_rank)
language sql
stable
security definer
set search_path = ''
as $$
	select event.id,
		coalesce(member.display_name, member.discord_name),
		member.card_photo_url,
		member.rank
	from public.events as event
	join public.members as member on member.id = event.created_by
	where event.status = 'published' and member.auth_user_id is not null;
$$;

-- As in site_reads_events_and_team: the team as their member cards show them, with the card photo and without
-- card_photo, which that photo already holds.
create function public.team_members()
returns table (
	name text,
	handle text,
	photo_url text,
	rank public.member_rank,
	site_roles public.internal_role[],
	favourite_anime text,
	visits integer
)
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url,
		member.rank,
		roles.site_roles,
		member.favourite_anime,
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer
	from public.members as member
	cross join lateral (
		select coalesce(array_agg(held.internal_role order by held.internal_role), '{}') as site_roles
		from public.member_internal_roles as held
		where held.member_id = member.id and held.internal_role in ('editor', 'web_developer')
	) as roles
	where member.auth_user_id is not null
		and member.in_server
		and (member.rank <> 'member' or cardinality(roles.site_roles) > 0)
	order by member.rank desc, coalesce(member.display_name, member.discord_name);
$$;

revoke all on function public.event_hosts(), public.team_members() from public, anon, authenticated, service_role;
grant execute on function public.event_hosts(), public.team_members() to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 4. A scanned member card (con staff)
-- ---------------------------------------------------------------------------------------------------

-- The scan shows the member's card as the member sees it, so with the card photo. Its columns change, so it is made
-- again; the rest is as in create_conventions.
drop function public.scan_member_card(bigint, uuid);

create function public.scan_member_card(target_event bigint, card uuid)
returns table (
	is_counted boolean,
	visits integer,
	scanned_today integer,
	name text,
	handle text,
	photo_url text,
	favourite_anime text,
	rank public.member_rank,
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
		member.card_photo_url,
		member.favourite_anime,
		member.rank,
		private.is_banned(member.id),
		private.banned_since(member.id);
end;
$$;

revoke all on function public.scan_member_card(bigint, uuid) from public, anon, authenticated, service_role;
grant execute on function public.scan_member_card(bigint, uuid) to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 5. No initials in the picture of #general
-- ---------------------------------------------------------------------------------------------------

-- Returns the props of a PictureSteps block without the initials of the messages in its pictures. Only this migration
-- uses it; it is dropped below.
create function private.drop_message_initials(props jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select case
		-- "is distinct from" and not "<>": a missing key gives null, and null <> 'array' is null, not true.
		when jsonb_typeof(props -> 'items') is distinct from 'array' then props
		else jsonb_set(props, '{items}', (
			select coalesce(jsonb_agg(
				case
					when jsonb_typeof(step.value #> '{picture,messages}') is distinct from 'array' then step.value
					else jsonb_set(step.value, '{picture,messages}', (
						select coalesce(jsonb_agg(
							case when jsonb_typeof(message.value) = 'object' then message.value - 'initials' else message.value end
							order by message.position
						), '[]'::jsonb)
						from jsonb_array_elements(step.value #> '{picture,messages}') with ordinality as message (value, position)
					))
				end
				order by step.position
			), '[]'::jsonb)
			from jsonb_array_elements(props -> 'items') with ordinality as step (value, position)
		))
	end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now). Nobody edited
-- anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(
		case
			when listed.block ->> 'block' = 'PictureSteps' then
				listed.block || jsonb_build_object('props', private.drop_message_initials(listed.block -> 'props'))
			else listed.block
		end
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_array_length(version.blocks) > 0;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.drop_message_initials(jsonb);
