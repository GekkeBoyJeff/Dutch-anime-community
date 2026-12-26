-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.describe_shift_change (
  target_staff bigint,
  target_block bigint
)
  RETURNS text
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select case
		when exists (
			select 1 from public.roster_entries as entry join public.blocks as own on own.id = entry.block_id
			where entry.staff_id = target_staff and own.ends_at = block.starts_at
		) then 'tot ' || private.format_clock_time(block.ends_at) || ' blijven'
		when exists (
			select 1 from public.roster_entries as entry join public.blocks as own on own.id = entry.block_id
			where entry.staff_id = target_staff and own.starts_at = block.ends_at
		) then 'al om ' || private.format_clock_time(block.starts_at) || ' beginnen'
		else private.format_clock_time(block.starts_at) || ' – ' || private.format_clock_time(block.ends_at) || ' op de stand staan'
	end
	from public.blocks as block
	where block.id = target_block;
$function$;