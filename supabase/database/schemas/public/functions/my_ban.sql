-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.my_ban() IS 'The signed-in member''s own standing ban, if any: from when and why. Security definer because a member who may not open Leden may not read the bans table; it answers only about the caller.';

GRANT ALL ON FUNCTION public.my_ban() TO authenticated;