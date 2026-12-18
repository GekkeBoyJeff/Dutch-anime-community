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