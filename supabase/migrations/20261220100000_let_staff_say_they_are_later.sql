-- Someone on a con's staff who will not be there when their shift starts says so from Start: "Ik ben later". They keep
-- their blocks; the roster shows from when they are there, and the event manager hears it.
--
-- - late_arrivals: per shift (a stretch of blocks after each other) the moment someone expects to arrive. Whoever reads
--   the roster reads it, so the staff does not while the event team deals the roster out again. Their line for the event manager is only in the notification, so nobody else reads it.
-- - public.report_late(): saves the moment, changes it, or without one takes it back, until the shift starts.

create table public.late_arrivals (
	staff_id bigint not null references public.staff (id) on delete cascade,
	shift_starts_at timestamptz not null,
	arrives_at timestamptz not null,
	said_at timestamptz not null default now(),
	primary key (staff_id, shift_starts_at),
	constraint late_arrivals_later_check check (arrives_at > shift_starts_at)
);

alter table public.late_arrivals enable row level security;
revoke all on public.late_arrivals from anon, authenticated;
grant select on public.late_arrivals to authenticated;

create policy "The event team and the staff read who is later" on public.late_arrivals
	for select to authenticated
	using (
		exists (
			select 1 from public.staff
			where staff.id = late_arrivals.staff_id
				and (select private.can_see_con(staff.event_id))
				and (
					(select private.access_level('events')) = 'edit'
					or not (select private.is_roster_hidden(staff.event_id))
				)
		)
	);

create function public.report_late(target_event bigint, shift_start timestamptz, arrival timestamptz default null, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_staff public.staff;
	event public.events;
	shift_end timestamptz;
	note_text text := left(nullif(trim(report_late.note), ''), 200);
begin
	select * into own_staff from public.staff
	where staff.event_id = target_event and staff.member_id = private.current_member_id();

	-- While the event team still deals out the roster nobody has a shift to be late for, and saying so would tell where
	-- they stand.
	if own_staff.id is not null and not private.is_roster_hidden(target_event) then
		select stretch.ends_at into shift_end
		from private.block_stretches(array(select entry.block_id from public.roster_entries as entry where entry.staff_id = own_staff.id)) as stretch
		where stretch.starts_at = shift_start;
	end if;

	if shift_end is null then
		raise exception 'report_late: that is not a shift of yours' using errcode = 'check_violation';
	end if;

	if shift_start <= now() then
		raise exception 'report_late: the shift has started' using errcode = 'check_violation';
	end if;

	if arrival <= shift_start or arrival >= shift_end then
		raise exception 'report_late: pick a moment during the shift' using errcode = 'check_violation';
	end if;

	if arrival is null then
		delete from public.late_arrivals where staff_id = own_staff.id and shift_starts_at = shift_start;

		if not found then
			return;
		end if;
	else
		insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at)
		values (own_staff.id, shift_start, arrival)
		on conflict (staff_id, shift_starts_at) do update set arrives_at = excluded.arrives_at, said_at = now();
	end if;

	select * into event from public.events where id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		event.created_by,
		'events',
		coalesce(member.display_name, member.discord_name) || case when arrival is null then ' is toch op tijd' else ' is later' end,
		case
			when arrival is null then private.dutch_time_span(shift_start, shift_end)
			else 'Rond ' || private.format_clock_time(arrival) || ' in plaats van ' || private.format_clock_time(shift_start)
		end || ' · ' || event.name || coalesce(' · “' || note_text || '”', ''),
		'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster'
	from public.members as member
	where member.id = own_staff.member_id and event.created_by is distinct from own_staff.member_id and event.created_by is not null;
end;
$$;

revoke all on function public.report_late(bigint, timestamptz, timestamptz, text) from public, anon, authenticated, service_role;
grant execute on function public.report_late(bigint, timestamptz, timestamptz, text) to authenticated;
