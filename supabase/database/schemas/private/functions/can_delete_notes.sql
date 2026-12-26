-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.can_delete_notes()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select coalesce(private.current_rank() in ('head_yakuza', 'oyabun'), false) or private.is_web_developer();
$function$;

COMMENT ON FUNCTION private.can_delete_notes() IS 'Whether the signed-in member deletes notes for good instead of archiving them: a head yakuza, the oyabun or a web developer, except a note about themselves, which they only archive (remove_member_note()). They alone also read archived notes, as long as they may open Leden (the select policy on member_notes).';

GRANT ALL ON FUNCTION private.can_delete_notes() TO authenticated;