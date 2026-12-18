CREATE FUNCTION public.my_warns()
  RETURNS TABLE (
    id           bigint,
    colour       public.warn_colour,
    reason       text,
    created_at   timestamp with time zone,
    counts_until timestamp with time zone,
    is_combined  boolean,
    merged_into  bigint
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select warn.id, warn.colour, warn.reason, warn.created_at, warn.counts_until, warn.is_combined, warn.merged_into
	from public.warns as warn
	where warn.member_id = private.current_member_id() and warn.revoked_at is null
	order by warn.created_at desc;
$function$;

GRANT ALL ON FUNCTION public.my_warns() TO authenticated;