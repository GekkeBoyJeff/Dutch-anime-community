-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_cons_editors()
  RETURNS TABLE (
    member_id bigint,
    name      text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where (select private.access_level('cons')) = 'edit'
		and member.auth_user_id is not null
		and private.member_access_level(member.id, 'cons') = 'edit'
	order by 2;
$function$;

COMMENT ON FUNCTION public.list_cons_editors() IS 'The members who may change Cons and can sign in, for the choice of who keeps the contact with a convention, and only for Cons with edit access. Security definer because Cons may not read the members table; member_access_level() gives each member''s access the way every policy of Cons works it out.';

GRANT ALL ON FUNCTION public.list_cons_editors() TO authenticated;