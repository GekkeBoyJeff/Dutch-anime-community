CREATE FUNCTION private.can_use_mailbox (
  target_mailbox_id bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.is_web_developer() or (
		private.may_hold_mailbox(private.current_member_id())
		and exists (
			select 1
			from public.mailbox_holders as holder
			where holder.mailbox_id = target_mailbox_id and holder.member_id = private.current_member_id()
		)
	);
$function$;

GRANT ALL ON FUNCTION private.can_use_mailbox(bigint) TO authenticated;