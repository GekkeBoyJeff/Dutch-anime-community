CREATE FUNCTION public.my_ban()
  RETURNS TABLE (
    created_at timestamp with time zone,
    reason     text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select ban.created_at, ban.reason
	from public.bans as ban
	where ban.member_id = private.current_member_id() and ban.lifted_at is null;
$function$;

GRANT ALL ON FUNCTION public.my_ban() TO authenticated;