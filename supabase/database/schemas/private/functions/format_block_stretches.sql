-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.format_block_stretches (
  block_ids bigint[]
)
  RETURNS text
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select string_agg(private.dutch_time_span(stretch.starts_at, stretch.ends_at), ', ' order by stretch.starts_at)
	from private.block_stretches(block_ids) as stretch;
$function$;