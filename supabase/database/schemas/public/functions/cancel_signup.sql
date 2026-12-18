CREATE FUNCTION public.cancel_signup (
  target_event bigint
)
  RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_member_id bigint := private.current_member_id();
	left_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'cancel_signup: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	delete from public.signups
	where event_id = target_event and member_id = own_member_id
	returning status into left_status;

	if left_status is null or left_status = 'waitlist' then
		return null;
	end if;

	return private.fill_open_spots(target_event);
end;
$function$;

GRANT ALL ON FUNCTION public.cancel_signup(bigint) TO authenticated;