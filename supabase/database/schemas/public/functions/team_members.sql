CREATE FUNCTION public.team_members()
  RETURNS TABLE (
    name            text,
    handle          text,
    photo_url       text,
    rank            public.member_rank,
    site_roles      public.internal_role[],
    favourite_anime text,
    visits          integer,
    about           text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url,
		member.rank,
		private.site_roles(member.id),
		member.favourite_anime,
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer,
		member.about
	from public.members as member
	where member.auth_user_id is not null
		and member.in_server
		and private.is_in_team(member.id)
	order by member.rank desc, coalesce(member.display_name, member.discord_name);
$function$;

GRANT ALL ON FUNCTION public.team_members() TO anon;

GRANT ALL ON FUNCTION public.team_members() TO authenticated;