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

GRANT ALL ON FUNCTION private.is_con_staff(bigint) TO authenticated;