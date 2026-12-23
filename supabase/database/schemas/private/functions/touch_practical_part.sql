CREATE FUNCTION private.touch_practical_part()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	new.updated_by := private.current_member_id();
	new.updated_at := now();

	return new;
end;
$function$;