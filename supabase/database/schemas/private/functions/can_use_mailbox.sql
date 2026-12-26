-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.can_use_mailbox(bigint) IS 'Whether the signed-in member may read, answer and archive the mail of a mailbox: a holder while they may hold a mailbox, and every web developer. The policies on mailboxes, their folders, conversations and mail ask it as the signed-in member; the conversations of forms and their mail are also open to who may use the forms (can_use_forms()). A conversation of a form belongs to its form: through the mailbox it is read, but not answered, archived or deleted, because it is answered as the form and is removed with it.';

GRANT ALL ON FUNCTION private.can_use_mailbox(bigint) TO authenticated;