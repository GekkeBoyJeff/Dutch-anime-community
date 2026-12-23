-- Whoever is put on the staff of a con hears it once the con is published. Until now they heard it the moment they were
-- added, also for a draft, which they cannot open: their notification led to a page that did not exist for them.
--
-- - private.tell_staff(): tells members that they are on the staff of a con, and where they choose their blocks.
-- - private.notify_new_staff() (trigger on staff): tells someone who is added to a con that is published.
-- - private.notify_staff_of_published_con() (trigger on events): tells everyone on the staff when a con goes out.

create function private.tell_staff(target_event bigint, member_ids bigint[])
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href)
	select member_id, 'events', 'Je staat in de staff van ' || event.name, 'Kies zelf je blokken.', private.my_blocks_url(event.id)
	from public.events as event
	cross join unnest(member_ids) as member_id
	where event.id = target_event;
$$;

create or replace function private.notify_new_staff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.member_id is not null
		and exists (select 1 from public.events as event where event.id = new.event_id and event.status = 'published')
	then
		perform private.tell_staff(new.event_id, array[new.member_id]);
	end if;

	return new;
end;
$$;

create function private.notify_staff_of_published_con()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	perform private.tell_staff(
		new.id,
		(select coalesce(array_agg(staff.member_id), '{}') from public.staff where staff.event_id = new.id and staff.member_id is not null)
	);

	return new;
end;
$$;

revoke all on function private.tell_staff(bigint, bigint[]) from public, anon, authenticated, service_role;
revoke all on function private.notify_staff_of_published_con() from public, anon, authenticated, service_role;

create trigger notify_staff_of_published_con
	after update of status on public.events
	for each row
	when (new.kind = 'con' and new.status = 'published' and old.status is distinct from new.status)
	execute function private.notify_staff_of_published_con();
