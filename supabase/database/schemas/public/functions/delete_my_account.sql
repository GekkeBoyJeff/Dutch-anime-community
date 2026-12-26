-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.delete_my_account()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	own_member_id bigint;
begin
	select id into own_member_id from public.members where auth_user_id = (select auth.uid());

	if own_member_id is null then
		raise exception 'delete_my_account: no signed-in member'
			using errcode = 'insufficient_privilege';
	end if;

	perform private.forget_member(own_member_id);
end;
$function$;

COMMENT ON FUNCTION public.delete_my_account() IS 'Account verwijderen under Jij: the signed-in member is forgotten (forget_member()). It takes no argument on purpose, so it can only ever delete the account of whoever calls it; security definer because a member may not do these steps themselves. An access token already handed out stays valid until it expires but belongs to no member any more, so every rule that asks for the member gives it nothing; it still reads what anyone signed in reads, such as published events.';

GRANT ALL ON FUNCTION public.delete_my_account() TO authenticated;