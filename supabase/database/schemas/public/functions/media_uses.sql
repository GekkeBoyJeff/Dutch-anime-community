CREATE FUNCTION public.media_uses (
  target_media bigint
)
  RETURNS TABLE (
    kind  text,
    id    bigint,
    title text
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select uses.kind, uses.id, uses.title
	from public.media as media
	cross join lateral private.find_media_uses(media.path) as uses
	where media.id = target_media
	order by uses.kind, uses.title;
$function$;

GRANT ALL ON FUNCTION public.media_uses(bigint) TO authenticated;