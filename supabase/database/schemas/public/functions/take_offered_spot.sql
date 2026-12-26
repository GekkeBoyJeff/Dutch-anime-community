-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.take_offered_spot (
  target_event bigint
)
  RETURNS public.signup_status
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_member_id bigint := private.current_member_id();
	offer public.signups;
begin
	if own_member_id is null then
		raise exception 'take_offered_spot: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	select * into offer
	from public.signups
	where event_id = target_event and member_id = own_member_id and status = 'offered';

	if offer.id is null then
		raise exception 'take_offered_spot: no offer for you' using errcode = 'no_data_found';
	end if;

	if offer.offer_expires_at <= now() then
		raise exception 'take_offered_spot: the 24 hours have passed' using errcode = 'check_violation';
	end if;

	update public.signups set status = 'signed_up', offer_expires_at = null where id = offer.id;
	return 'signed_up';
end;
$function$;

GRANT ALL ON FUNCTION public.take_offered_spot(bigint) TO authenticated;