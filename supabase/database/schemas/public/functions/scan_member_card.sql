-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.scan_member_card (
  target_event bigint,
  card         uuid
)
  RETURNS public.card_scan
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member_card: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where card_token = card;

	if visitor.id is null then
		raise exception 'scan_member_card: unknown card' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, true);
end;
$function$;

COMMENT ON FUNCTION public.scan_member_card(bigint,uuid) IS 'Counts a visitor by the secret code behind their card''s QR (card_token), for whoever may scan at the event now (can_scan()). A banned member''s scan counts as well; the answer only says that they are banned.';

GRANT ALL ON FUNCTION public.scan_member_card(bigint, uuid) TO authenticated;