-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.media_uses(bigint) IS 'The pages and posts that show one photo of the media library, for its removal in Inhoud › Media. It runs as the caller, so only who may open Inhoud reads the photo''s row and gets an answer; anyone else gets none.';

GRANT ALL ON FUNCTION public.media_uses(bigint) TO authenticated;