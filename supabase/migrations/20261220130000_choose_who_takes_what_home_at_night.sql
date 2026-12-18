-- On a con of more than one day most things stay at the stand at night, but a camera or the prizes of a quiz go home
-- with someone. The event team chooses per thing on the packing list who takes it, and they hear what to take and when
-- to bring it back.
--
-- - packing_nights: which thing goes home with whom on the night after a day of the con. What is not in it stays at the
--   stand.
-- - con_edition_days.night_arranged_at: when the event team said so for the night after that day, also when everything
--   stays; empty while it has not.
-- - public.arrange_night(): saves the choice for one night, and tells whoever got something or no longer has anything.

create table public.packing_nights (
	item_id bigint not null references public.packing_list (id) on delete cascade,
	day_id bigint not null references public.con_edition_days (id) on delete cascade,
	staff_id bigint not null references public.staff (id) on delete cascade,
	primary key (item_id, day_id)
);

create index packing_nights_day_id_idx on public.packing_nights (day_id);
create index packing_nights_staff_id_idx on public.packing_nights (staff_id);

alter table public.packing_nights enable row level security;
revoke all on public.packing_nights from anon, authenticated;
grant select on public.packing_nights to authenticated;

create policy "The event team and the staff read who takes what home" on public.packing_nights
	for select to authenticated
	using (
		exists (
			select 1 from public.packing_list as item
			where item.id = packing_nights.item_id and (select private.can_see_con(item.event_id))
		)
	);

alter table public.con_edition_days add column night_arranged_at timestamptz;

-- `picks` is a list of {"item_id", "staff_id"}: only what goes home.
create function public.arrange_night(target_day bigint, picks jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	con_day public.con_edition_days;
	next_day public.con_edition_days;
	event public.events;
	opens_at timestamptz;
	told_before bigint[];
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'arrange_night: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into con_day from public.con_edition_days where id = target_day;
	select * into event from public.events where id = con_day.event_id for update;
	select * into next_day from public.con_edition_days where event_id = con_day.event_id and day > con_day.day order by day limit 1;

	if event.id is null or event.status <> 'published' then
		raise exception 'arrange_night: the con is not published' using errcode = 'check_violation';
	end if;

	if next_day.id is null then
		raise exception 'arrange_night: the con has no day after this one' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from jsonb_to_recordset(picks) as pick (item_id bigint, staff_id bigint)
		where not exists (select 1 from public.packing_list as item where item.id = pick.item_id and item.event_id = event.id)
			or not exists (select 1 from public.staff where staff.id = pick.staff_id and staff.event_id = event.id)
	) then
		raise exception 'arrange_night: no such thing or staff on this con' using errcode = 'no_data_found';
	end if;

	opens_at := (next_day.day + next_day.opens_at) at time zone 'Europe/Amsterdam';
	told_before := array(select distinct staff_id from public.packing_nights where day_id = target_day);

	-- Whoever gets something they did not have yet, with everything they take.
	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Neem vannacht mee: ' || taken.things,
		'Breng het ' || split_part(private.dutch_time_span(opens_at, opens_at), ' – ', 1) || ' terug · ' || event.name,
		'/dashboard/'
	from (
		select pick.staff_id,
			case
				when count(*) = 1 then min(item.name)
				else array_to_string((array_agg(item.name order by item.id))[1:count(*)::integer - 1], ', ')
					|| ' en ' || (array_agg(item.name order by item.id))[count(*)::integer]
			end as things,
			bool_or(kept.item_id is null) as has_new
		from jsonb_to_recordset(picks) as pick (item_id bigint, staff_id bigint)
		join public.packing_list as item on item.id = pick.item_id
		left join public.packing_nights as kept on kept.day_id = target_day and kept.item_id = pick.item_id and kept.staff_id = pick.staff_id
		group by pick.staff_id
	) as taken
	join public.staff on staff.id = taken.staff_id
	where taken.has_new and staff.member_id is not null and staff.member_id is distinct from private.current_member_id();

	delete from public.packing_nights where day_id = target_day;
	insert into public.packing_nights (item_id, day_id, staff_id)
	select pick.item_id, target_day, pick.staff_id from jsonb_to_recordset(picks) as pick (item_id bigint, staff_id bigint);
	update public.con_edition_days set night_arranged_at = now() where id = target_day;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events', 'Je hoeft vannacht toch niets mee te nemen', event.name, '/dashboard/'
	from public.staff
	where staff.id = any (told_before)
		and staff.member_id is not null
		and staff.member_id is distinct from private.current_member_id()
		and not exists (select 1 from public.packing_nights where day_id = target_day and staff_id = staff.id);
end;
$$;

revoke all on function public.arrange_night(bigint, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.arrange_night(bigint, jsonb) to authenticated;
