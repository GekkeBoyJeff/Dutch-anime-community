-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.convention_edition_numbers (
  target_convention bigint
)
  RETURNS TABLE (
    event_id        bigint,
    staff_count     integer,
    scanned_members integer,
    costs_cents     bigint
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select
		edition.event_id,
		(select count(*)::integer from public.staff where staff.event_id = edition.event_id),
		(select count(*)::integer from public.scans where scans.event_id = edition.event_id),
		(select sum(cost.amount_cents)::bigint from public.costs as cost where cost.event_id = edition.event_id)
	from public.con_editions as edition
	join public.events as event on event.id = edition.event_id
	where edition.convention_id = target_convention
		and (select private.access_level('cons')) <> 'none'
		and (event.status = 'published' or (select private.access_level('events')) = 'edit');
$function$;

COMMENT ON FUNCTION public.convention_edition_numbers(bigint) IS 'The staff, the scans and the costs of each edition of a convention, as two counts and a sum, for whoever may open Cons and only for editions whose event they may see. Security definer because a member with Cons may not read the staff, the scans or the costs themselves; it never hands out a row or a name.';

GRANT ALL ON FUNCTION public.convention_edition_numbers(bigint) TO authenticated;