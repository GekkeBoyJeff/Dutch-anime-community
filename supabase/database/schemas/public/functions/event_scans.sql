-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.event_scans (
  target_event bigint
)
  RETURNS TABLE (
    member_id  bigint,
    scanned_on date,
    scanned_at timestamp with time zone,
    name       text,
    handle     text,
    photo_url  text
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if not private.can_scan(target_event) then
		raise exception 'event_scans: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	return query
	select
		scan.member_id,
		scan.scanned_on,
		scan.scanned_at,
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url
	from public.scans as scan
	join public.members as member on member.id = scan.member_id
	where scan.event_id = target_event
	order by scan.scanned_at desc, scan.id desc;
end;
$function$;

GRANT ALL ON FUNCTION public.event_scans(bigint) TO authenticated;