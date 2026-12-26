-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.fill_spots_after_new_limit()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.signup_limit is distinct from old.signup_limit then
		perform private.fill_open_spots(new.id);
	end if;
	return new;
end;
$function$;