-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.scan_member (
  target_event  bigint,
  target_member bigint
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
		raise exception 'scan_member: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where id = target_member and auth_user_id is not null;

	if visitor.id is null then
		raise exception 'scan_member: unknown member' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, false);
end;
$function$;

GRANT ALL ON FUNCTION public.scan_member(bigint, bigint) TO authenticated;