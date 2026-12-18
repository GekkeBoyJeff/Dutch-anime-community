CREATE FUNCTION private.event_page_url (
  target_event bigint
)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select '/dashboard/evenementen/evenement/?id=' || target_event;
$function$;