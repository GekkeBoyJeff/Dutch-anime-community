CREATE FUNCTION private.build_at_night (
  moment timestamp with time zone DEFAULT now()
)
  RETURNS boolean
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	if extract(hour from moment at time zone 'Europe/Amsterdam') <> 4 then
		return false;
	end if;

	perform private.request_deploy();

	return true;
end;
$function$;