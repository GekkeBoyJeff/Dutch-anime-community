CREATE FUNCTION private.is_convention_staff (
  target_convention bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.con_editions as edition
		join public.staff on staff.event_id = edition.event_id
		where edition.convention_id = target_convention
			and staff.member_id = (select private.current_member_id())
	);
$function$;

GRANT ALL ON FUNCTION private.is_convention_staff(bigint) TO authenticated;