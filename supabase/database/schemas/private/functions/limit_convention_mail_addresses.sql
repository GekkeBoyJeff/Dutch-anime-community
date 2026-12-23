CREATE FUNCTION private.limit_convention_mail_addresses()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform 1 from public.conventions where id = new.convention_id for update;

	if (select count(*) from public.convention_mail_addresses where convention_id = new.convention_id) >= 20 then
		raise exception 'A convention has at most 20 mail addresses' using errcode = '23514';
	end if;

	return new;
end;
$function$;