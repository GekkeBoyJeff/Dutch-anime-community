-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.limit_convention_mail_addresses() IS 'Trigger that caps the mail addresses of a convention, which a check constraint cannot count. Security definer so it counts every row whoever inserts, and it locks the convention first, so two saves at the same moment cannot pass the cap together.';