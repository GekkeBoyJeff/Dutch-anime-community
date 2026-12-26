-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.my_blocks_url (
  target_event bigint
)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select '/dashboard/evenementen/mijn-blokken/?id=' || target_event;
$function$;