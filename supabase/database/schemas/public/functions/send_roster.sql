-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.send_roster (
  target_event bigint
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	event_name text;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'send_roster: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select name into event_name from public.events where id = target_event and status = 'published' for update;

	if event_name is null or not private.is_roster_hidden(target_event) then
		raise exception 'send_roster: there is no roster to send' using errcode = 'check_violation';
	end if;

	update public.con_editions set roster_sent_at = now() where event_id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		staff.member_id,
		'events',
		case when own.spans is null then 'Het rooster van ' || event_name || ' is er' else 'Je blokken voor ' || event_name || ' zijn er' end,
		coalesce(upper(left(own.spans, 1)) || substr(own.spans, 2), 'Je bent deze keer niet ingedeeld.'),
		private.my_blocks_url(target_event)
	from public.staff
	cross join lateral (
		select private.format_block_stretches(array_agg(entry.block_id)) as spans
		from public.roster_entries as entry
		where entry.staff_id = staff.id
	) as own
	where staff.event_id = target_event and staff.member_id is not null;

	get diagnostics told = row_count;

	return told;
end;
$function$;

GRANT ALL ON FUNCTION public.send_roster(bigint) TO authenticated;