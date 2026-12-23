CREATE FUNCTION private.may_open_messages (
  target_member_id bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.may_hold_mailbox(target_member_id)
		or exists (
			select 1
			from public.member_internal_roles as held
			where held.member_id = target_member_id
				and held.internal_role = 'web_developer'
		);
$function$;