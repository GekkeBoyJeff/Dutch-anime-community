-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.tier_for_total (
  total_cents bigint
)
  RETURNS public.supporter_tier
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select case
		when total_cents >= 1250 then 'kyoudai'
		when total_cents >= 750 then 'kaikei'
		when total_cents >= 500 then 'shatei'
	end::public.supporter_tier;
$function$;