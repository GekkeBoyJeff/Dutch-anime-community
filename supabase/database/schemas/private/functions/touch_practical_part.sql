-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.touch_practical_part() IS 'Trigger on the parts of a convention''s Informatie: who changed a part last and when come from the database, whatever the browser sends.';