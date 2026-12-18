CREATE FUNCTION public.my_card_token()
  RETURNS uuid
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.card_token
	from public.members as member
	where member.auth_user_id = (select auth.uid());
$function$;

GRANT ALL ON FUNCTION public.my_card_token() TO authenticated;