-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.sign_up (
  target_event bigint
)
  RETURNS public.signup_status
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_member_id bigint := private.current_member_id();
	event public.events;
	existing public.signup_status;
	taken integer;
	new_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'sign_up: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published' for update;

	if event.id is null then
		raise exception 'sign_up: no such event' using errcode = 'no_data_found';
	end if;

	-- A weekly event never ends; any other event closes once it is over.
	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		raise exception 'sign_up: the event is over' using errcode = 'check_violation';
	end if;

	select status into existing from public.signups where event_id = target_event and member_id = own_member_id;

	if existing is not null then
		return existing;
	end if;

	select count(*) into taken
	from public.signups
	where event_id = target_event and status in ('signed_up', 'offered');

	new_status := 'signed_up';
	if event.signup_limit is not null and taken >= event.signup_limit then
		if not event.has_waitlist then
			raise exception 'sign_up: the event is full' using errcode = 'check_violation';
		end if;

		new_status := 'waitlist';
	end if;

	insert into public.signups (event_id, member_id, status) values (target_event, own_member_id, new_status);
	return new_status;
end;
$function$;

COMMENT ON FUNCTION public.sign_up(bigint) IS 'Signs the signed-in member up for a published event: with a spot, or on the waiting list when it is full and has one. Anyone signed in may sign up, whatever their standing, so there is no check on bans. Security definer because nobody may insert signups directly; the event row is locked while the spots are counted.';

GRANT ALL ON FUNCTION public.sign_up(bigint) TO authenticated;