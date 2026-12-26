-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.cancel_signup (
  target_event bigint
)
  RETURNS boolean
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
		return false;
	end if;

	return private.fill_open_spots(target_event);
end;
$function$;

COMMENT ON FUNCTION public.cancel_signup(bigint) IS 'Takes the signed-in member off the list of an event (a spot, an offer or the waiting list) and offers a spot that frees up to the waiting list. Answers only whether the spot went to the next on the waiting list, so the toast can say so, never to whom: anyone with a Discord account can sign in, and who goes is for the event team. Security definer because nobody writes signups directly; it locks the event while the list moves.';

GRANT ALL ON FUNCTION public.cancel_signup(bigint) TO authenticated;