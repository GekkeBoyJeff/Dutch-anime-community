-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.counting_warns (
  target_member bigint,
  target_colour public.warn_colour
)
  RETURNS integer
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select count(*)::integer
	from public.warns
	where member_id = target_member
		and colour = target_colour
		and revoked_at is null
		and merged_into is null
		and counts_until > now();
$function$;