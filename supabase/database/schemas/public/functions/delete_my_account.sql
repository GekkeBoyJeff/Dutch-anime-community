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

GRANT ALL ON FUNCTION public.delete_my_account() TO authenticated;