CREATE FUNCTION private.may_hold_mailbox (
  target_member_id bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.members
		where id = target_member_id
			and auth_user_id is not null
			and rank >= 'yakuza'
	);
$function$;

GRANT ALL ON FUNCTION private.may_hold_mailbox(bigint) TO authenticated;