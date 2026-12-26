-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.refuse_thank_you_wall_without_support()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if not private.may_be_on_thank_you_wall(new.id) then
		raise exception 'members: only who gave on Ko-fi can put their name on the Thank you wall' using errcode = 'check_violation';
	end if;

	return new;
end;
$function$;

COMMENT ON FUNCTION private.refuse_thank_you_wall_without_support() IS 'Trigger on members that refuses switching a name on for the Thank you wall without a donation. Security definer, because the member who saves may not execute the rule, and without access to Geld may not read the Ko-fi names and incomes it looks at.';