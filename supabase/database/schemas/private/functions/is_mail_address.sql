-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_mail_address (
  address text
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select char_length(address) <= 254 and address ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$';
$function$;