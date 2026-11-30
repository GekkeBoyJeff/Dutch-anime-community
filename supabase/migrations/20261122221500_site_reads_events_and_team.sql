-- The site reads the agenda and the team at build (decision "De site leest uit Supabase", V2). The site is a static
-- export: `next build` reads what is published with the publishable key, as anon (not signed in), so anon may read
-- exactly what the site shows and nothing more.
--
-- Published events and their programme become readable for anon, without who made them and never an address: the
-- address of a meetup stays in event_addresses, which anon cannot read. Who hosts an event and who is in the team
-- come through two functions, because anon may not read the members table: they hand out only what the site shows.


-- ---------------------------------------------------------------------------------------------------
-- 1. Published events and their programme
-- ---------------------------------------------------------------------------------------------------

create policy "The site reads published events"
on public.events for select
to anon
using (status = 'published');

-- Not created_by or created_at: the host comes through event_hosts(), with only what the site shows of them.
grant select (
	id, slug, kind, status, photo_path, name, short_description, description, starts_at, ends_at, place, is_weekly,
	signup_limit, contribution, bring_along, age_note
) on public.events to anon;

-- The subquery on events runs under the policy above, so anon reads the programme of a published event only.
create policy "The site reads the programme of published events"
on public.programme_items for select
to anon
using (exists (select 1 from public.events as event where event.id = programme_items.event_id));

-- Not host_member_id: the site shows the time and what happens, not who runs it.
grant select (id, event_id, starts_at, duration_minutes, title, note) on public.programme_items to anon;


-- ---------------------------------------------------------------------------------------------------
-- 2. Who hosts an event, and who is in the team
-- ---------------------------------------------------------------------------------------------------

-- RPC for the site's build: the member who made each published event, as its page and cards show them ("Georganiseerd
-- door Name Surname · eventmanager", "Name organiseert"): the name they chose, their rank, and their Discord photo
-- unless they picked Amelia for their card. A deleted account (no Auth user left, V31) is left out, so its events
-- show no host.
--
-- SECURITY DEFINER because anon may not read members; it returns these three things only.
create function public.event_hosts()
returns table (event_id bigint, name text, avatar_url text, rank public.member_rank)
language sql
stable
security definer
set search_path = ''
as $$
	select event.id,
		coalesce(member.display_name, member.discord_name),
		case when member.card_photo = 'discord' then member.discord_avatar_url end,
		member.rank
	from public.events as event
	join public.members as member on member.id = event.created_by
	where event.status = 'published' and member.auth_user_id is not null;
$$;

-- RPC for the site's build: the team on Het team and Over DAC (the Team block), as their member cards show them. The
-- team is everyone with a rank above member, and a member who writes or builds the site (editor, web developer);
-- only who still has an account and is in the server. Per person: the name they chose, their Discord handle, their
-- Discord photo unless they picked Amelia (card_photo), their rank, their site roles, their favourite anime and how
-- often their card was scanned at the stand.
--
-- Never the supporter tier: that someone gave is public only on the Thank you wall, by their own choice. Never the
-- treasurer role: it is not on the site.
--
-- SECURITY DEFINER because anon may not read members, internal roles or scans; it returns only the card.
create function public.team_members()
returns table (
	name text,
	handle text,
	avatar_url text,
	card_photo public.card_photo,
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
		case when member.card_photo = 'discord' then member.discord_avatar_url end,
		member.card_photo,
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
