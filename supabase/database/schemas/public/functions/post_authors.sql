-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.post_authors() IS 'Who published each published post, by the name the dashboard shows, for the build of the site. Security definer because anon may not read the members table; it gives only that name, and only for published posts.';

GRANT ALL ON FUNCTION public.post_authors() TO anon;

GRANT ALL ON FUNCTION public.post_authors() TO authenticated;