-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.mail_sync_batch_size()
  RETURNS integer
  LANGUAGE sql
  IMMUTABLE
  AS $function$
	select 25;
$function$;