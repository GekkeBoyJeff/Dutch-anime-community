-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.team_members() IS 'The team as their member cards show them on the public site: everyone with a rank above member or a role that builds the site, who has an account and is in the server. Never the supporter tier, which is public only on the Thank you wall by the member''s own choice, and never the treasurer role, which is not on the site. Security definer because anon may not read members, internal roles or scans; it returns only the card.';

GRANT ALL ON FUNCTION public.team_members() TO anon;

GRANT ALL ON FUNCTION public.team_members() TO authenticated;