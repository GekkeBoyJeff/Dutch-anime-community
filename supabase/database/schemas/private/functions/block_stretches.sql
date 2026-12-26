-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.block_stretches (
  block_ids bigint[]
)
  RETURNS TABLE (
    starts_at timestamp with time zone,
    ends_at   timestamp with time zone
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	with ordered as (
		select block.day_id, block.starts_at, block.ends_at,
			lag(block.ends_at) over (partition by block.day_id order by block.starts_at) as previous_end
		from public.blocks as block
		where block.id = any (block_ids)
	),
	numbered as (
		select ordered.*,
			count(*) filter (where previous_end is distinct from ordered.starts_at)
				over (partition by day_id order by ordered.starts_at) as stretch
		from ordered
	)
	select min(numbered.starts_at), max(numbered.ends_at)
	from numbered
	group by day_id, stretch
	order by 1;
$function$;