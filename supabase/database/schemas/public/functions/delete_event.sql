-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.delete_event (
  target_event bigint,
  message      text   DEFAULT NULL::text
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	event public.events;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'delete_event: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event for update;

	if event.id is null then
		raise exception 'delete_event: no such event' using errcode = 'no_data_found';
	end if;

	insert into public.notifications (member_id, kind, title, body)
	select
		signup.member_id,
		'events',
		event.name || ' gaat niet door',
		coalesce(nullif(trim(message), ''), 'Het evenement is verwijderd.')
	from public.signups as signup
	where signup.event_id = target_event;

	get diagnostics told = row_count;

	delete from public.events where id = target_event;
	return told;
end;
$function$;

COMMENT ON FUNCTION public.delete_event(bigint,text) IS 'Deletes an event for the event team, after telling everyone on its list that it does not go ahead. A function because there is no delete grant on events: the telling must come first.';

GRANT ALL ON FUNCTION public.delete_event(bigint, text) TO authenticated;