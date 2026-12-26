-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.can_see_con (
  target_event bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select private.access_level('events') = 'edit' or private.is_con_staff(target_event);
$function$;

COMMENT ON FUNCTION private.can_see_con(bigint) IS 'Whether the signed-in member may see the staff, roster and packing list of a con: the event team (edit access to Evenementen), or the con''s own staff. The policies of the roster ask it as the signed-in member.';

GRANT ALL ON FUNCTION private.can_see_con(bigint) TO authenticated;