-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.is_roster_hidden(bigint) IS 'Whether the event team is still dealing out the roster of a con: until the roster is sent, the policies hide roster_entries and late_arrivals from the staff.';

GRANT ALL ON FUNCTION private.is_roster_hidden(bigint) TO authenticated;