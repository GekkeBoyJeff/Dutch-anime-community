-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_con_staff (
  target_event bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.staff
		where staff.event_id = target_event
			and staff.member_id = (select private.current_member_id())
	);
$function$;

COMMENT ON FUNCTION private.is_con_staff(bigint) IS 'Whether the signed-in member is on the staff of a con. Security definer so the policies on staff can ask it without running into their own policy, which would loop; policies run as the signed-in member, so authenticated may execute it.';

GRANT ALL ON FUNCTION private.is_con_staff(bigint) TO authenticated;