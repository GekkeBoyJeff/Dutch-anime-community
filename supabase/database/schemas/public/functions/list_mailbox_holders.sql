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

GRANT ALL ON FUNCTION public.list_mailbox_holders() TO authenticated;