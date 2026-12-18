CREATE FUNCTION private.touch_post()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	new.updated_at := now();

	return new;
end;
$function$;