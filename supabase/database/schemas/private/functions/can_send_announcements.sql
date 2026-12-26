-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.can_send_announcements()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select coalesce(private.current_rank() = 'oyabun', false);
$function$;

COMMENT ON FUNCTION private.can_send_announcements() IS 'Whether the signed-in member may send a notification of their own to everyone or to roles (send_announcement()) and count who it reaches (count_announcement_audience()): the oyabun alone, because it reaches every member at once. Only those two call it, as their owner, so nobody else may execute it; it runs as that caller and reads the rank through current_rank().';