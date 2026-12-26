-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_mailbox_holders()
  RETURNS TABLE (
    id         bigint,
    name       text,
    avatar_url text,
    rank       public.member_rank
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if not (private.is_web_developer() or coalesce(private.current_rank() = 'oyabun', false)) then
		raise exception 'Only a web developer or the Oyabun lists who may hold a mailbox' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.may_hold_mailbox(member.id)
	order by 2;
end;
$function$;

COMMENT ON FUNCTION public.list_mailbox_holders() IS 'The members who may hold a mailbox, with only their id, name, Discord photo and rank, for a web developer or the oyabun. A function and not a policy on members: a web developer may have no access to Leden or Beheer, and a policy would show them every column the browser may read of those members, such as their Discord id and when they were last seen.';

GRANT ALL ON FUNCTION public.list_mailbox_holders() TO authenticated;