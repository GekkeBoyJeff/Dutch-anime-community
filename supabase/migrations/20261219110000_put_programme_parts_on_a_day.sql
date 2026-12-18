-- The programme of a con says on which day a part is, and which parts are only for the staff, such as setting up.
--
-- - programme_items.day: the day of the con the part is on, one of its con_edition_days. Moving a day takes its parts
--   with it, and removing a day removes them. Null for an event that is no con, and for a part made before this, which
--   is on every day.
-- - programme_items.is_staff_only: the part is for the con's staff and the event team; visitors and the site do not read
--   it.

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
