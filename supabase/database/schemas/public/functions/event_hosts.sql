CREATE FUNCTION public.event_hosts()
  RETURNS TABLE (
    event_id  bigint,
    name      text,
    photo_url text,
    rank      public.member_rank
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select event.id,
		coalesce(member.display_name, member.discord_name),
		member.card_photo_url,
		member.rank
	from public.events as event
	join public.members as member on member.id = event.created_by
	where event.status = 'published' and member.auth_user_id is not null;
$function$;

GRANT ALL ON FUNCTION public.event_hosts() TO anon;

GRANT ALL ON FUNCTION public.event_hosts() TO authenticated;