CREATE FUNCTION private.create_con_edition()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	insert into public.con_editions (event_id) values (new.id);
	return new;
end;
$function$;