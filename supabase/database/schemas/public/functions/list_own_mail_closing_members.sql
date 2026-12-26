-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_own_mail_closing_members()
  RETURNS TABLE (
    id         bigint,
    name       text,
    avatar_url text
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer lists who uses their own closing' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.mail_closings as closing
	join public.members as member on member.id = closing.member_id
	where closing.is_used
	order by 2;
end;
$function$;

COMMENT ON FUNCTION public.list_own_mail_closing_members() IS 'The members whose answers get their own closing, for the web developers only: who they are, never their closing, because nobody reads another member''s closing.';

GRANT ALL ON FUNCTION public.list_own_mail_closing_members() TO authenticated;