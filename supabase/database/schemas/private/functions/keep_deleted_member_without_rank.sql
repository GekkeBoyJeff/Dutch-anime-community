-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.keep_deleted_member_without_rank()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	new.rank := 'member';
	new.rank_synced_at := null;
	return new;
end;
$function$;