-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.refuse_removing_used_media()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	if exists (select 1 from private.find_media_uses(old.path)) then
		raise exception 'This photo is still on a page or a post; take it out there first'
			using errcode = 'foreign_key_violation';
	end if;

	return old;
end;
$function$;