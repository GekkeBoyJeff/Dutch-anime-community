-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.count_staff (
  target_event bigint DEFAULT NULL::bigint
)
  RETURNS integer
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'count_staff: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if target_event is null then
		return (select count(*)::integer from public.members where rank <> 'member' and auth_user_id is not null);
	end if;

	return (
		select count(*)::integer
		from public.members as member
		where member.auth_user_id is not null
			and exists (select 1 from public.staff where staff.event_id = target_event and staff.member_id = member.id)
	);
end;
$function$;

COMMENT ON FUNCTION public.count_staff(bigint) IS 'How many members a survey would reach among the staff, for Inhoud with edit access, who alone send a survey. The staff of a con is read only by the event team and that staff, so this runs as its owner, past RLS, checks the access itself and gives only the number.';

GRANT ALL ON FUNCTION public.count_staff(bigint) TO authenticated;