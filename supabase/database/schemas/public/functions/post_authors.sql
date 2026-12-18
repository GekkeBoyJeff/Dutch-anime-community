CREATE FUNCTION public.post_authors()
  RETURNS TABLE (
    post_id bigint,
    name    text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select post.id, coalesce(member.display_name, member.discord_name)
	from public.posts as post
	join public.members as member on member.id = post.published_by
	where post.status = 'published';
$function$;

GRANT ALL ON FUNCTION public.post_authors() TO anon;

GRANT ALL ON FUNCTION public.post_authors() TO authenticated;