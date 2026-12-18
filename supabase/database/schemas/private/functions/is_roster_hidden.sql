CREATE FUNCTION private.is_roster_hidden (
  target_event bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1 from public.con_editions
		where event_id = target_event and team_fills_roster and roster_sent_at is null
	);
$function$;

GRANT ALL ON FUNCTION private.is_roster_hidden(bigint) TO authenticated;