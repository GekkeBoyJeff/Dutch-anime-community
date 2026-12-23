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

GRANT ALL ON FUNCTION public.content_people(bigint[]) TO authenticated;