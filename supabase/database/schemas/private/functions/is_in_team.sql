-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_in_team (
  target_member bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.members as member
		where member.id = target_member
			and (member.rank <> 'member' or private.site_roles(member.id) <> '{}')
	);
$function$;

COMMENT ON FUNCTION private.is_in_team(bigint) IS 'Whether a member is in the team: a rank above member, or a role that builds the site (site_roles()); team_members() gives a card on the public team page only to those of them who also have an account and are in the server. Security definer so it answers for any member, past the policies of members and member_internal_roles: without Leden or Beheer access a signed-in member reads only their own member row, and without Beheer access only their own roles. Only team_members() calls it, as its owner, so no role may execute it.';