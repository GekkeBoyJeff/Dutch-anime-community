-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.banned_since (
  target_member bigint
)
  RETURNS date
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select (created_at at time zone 'Europe/Amsterdam')::date
	from public.bans
	where member_id = target_member and lifted_at is null;
$function$;