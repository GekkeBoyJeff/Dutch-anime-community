-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.my_card_token() IS 'The signed-in member''s own card token, for the QR on their card. Security definer because card_token is in no grant; it returns only the caller''s own token.';

GRANT ALL ON FUNCTION public.my_card_token() TO authenticated;