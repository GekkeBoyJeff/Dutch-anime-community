-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.is_convention_staff(bigint) IS 'Whether the signed-in member is on the staff of one of the convention''s editions. Security definer, like is_con_staff(), so it reads the editions and their staff whatever the caller may see of them; the policies on conventions and their Informatie ask it as the signed-in member.';

GRANT ALL ON FUNCTION private.is_convention_staff(bigint) TO authenticated;