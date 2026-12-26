-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.content_people (
  member_ids bigint[]
)
  RETURNS TABLE (
    member_id  bigint,
    name       text,
    avatar_url text,
    is_editor  boolean
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url,
		exists (
			select 1 from public.member_internal_roles as held
			where held.member_id = member.id and held.internal_role = 'editor'
		)
	from public.members as member
	where member.id = any (member_ids) and private.access_level('content') <> 'none';
$function$;

COMMENT ON FUNCTION public.content_people(bigint[]) IS 'The name, the photo and whether they hold the editor role, of the members Inhoud shows (who edited a page, who wrote a post, the web developer), for whoever may open Inhoud. Security definer because access to Inhoud gives no read on those rows: only Leden and Beheer read every member, only Beheer reads every role, and anyone else reads only their own. So Inhoud gets exactly the members it asks for through here.';

GRANT ALL ON FUNCTION public.content_people(bigint[]) TO authenticated;