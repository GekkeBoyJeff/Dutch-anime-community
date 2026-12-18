CREATE FUNCTION private.page_editor_url (
  target_page bigint
)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select '/dashboard/inhoud/pagina/?id=' || target_page;
$function$;