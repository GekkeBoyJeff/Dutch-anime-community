-- The programme of a con says on which day a part is, and which parts are only for the staff, such as setting up.
--
-- - programme_items.day: the day of the con the part is on, one of its con_edition_days. Moving a day takes its parts
--   with it, and removing a day removes them. Null for an event that is no con, and for a part made before this, which
--   is on every day.
-- - programme_items.is_staff_only: the part is for the con's staff and the event team; visitors and the site do not read
--   it.
-- - public.event_people(): gives the host of such a part only to who reads the part. It runs past RLS, so it names them
--   itself.

alter table public.programme_items
	add column day date,
	add column is_staff_only boolean not null default false,
	add constraint programme_items_day_fkey
		foreign key (event_id, day) references public.con_edition_days (event_id, day) on update cascade on delete cascade;

-- The rights on this table are given per column: the dashboard writes both, the site reads both, because it asks for the
-- parts for visitors itself.
grant insert (day, is_staff_only), update (day, is_staff_only) on public.programme_items to authenticated;
grant select (day, is_staff_only) on public.programme_items to anon;

drop policy "Members read the programme of the events they see" on public.programme_items;
drop policy "The site reads the programme of published events" on public.programme_items;

create policy "Members read the programme, the staff also its own parts" on public.programme_items
	for select to authenticated
	using (
		exists (select 1 from public.events as event where event.id = programme_items.event_id)
		and (
			not is_staff_only
			or (select private.access_level('events')) = 'edit'
			or private.is_con_staff(event_id)
		)
	);

create policy "The site reads the programme for visitors" on public.programme_items
	for select to anon
	using (
		not is_staff_only
		and exists (select 1 from public.events as event where event.id = programme_items.event_id)
	);

create or replace function public.event_people(target_event bigint)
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
				select item.host_member_id
				from public.programme_items as item
				where item.event_id = target_event and (not item.is_staff_only or private.can_see_con(target_event))
			)
			or member.id = (select event.created_by from public.events as event where event.id = target_event)
		);
$$;
