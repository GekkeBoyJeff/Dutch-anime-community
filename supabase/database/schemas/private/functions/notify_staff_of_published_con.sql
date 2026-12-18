CREATE FUNCTION private.notify_staff_of_published_con()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform private.tell_staff(
		new.id,
		(select coalesce(array_agg(staff.member_id), '{}') from public.staff where staff.event_id = new.id and staff.member_id is not null)
	);

	return new;
end;
$function$;