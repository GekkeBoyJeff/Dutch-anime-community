CREATE FUNCTION private.mail_sync_batch_size()
  RETURNS integer
  LANGUAGE sql
  IMMUTABLE
  AS $function$
	select 25;
$function$;