-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.can_answer_mail()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.can_use_forms()
		or private.is_web_developer()
		or (
			private.may_hold_mailbox(private.current_member_id())
			and exists (select 1 from public.mailbox_holders as holder where holder.member_id = private.current_member_id())
		);
$function$;

COMMENT ON FUNCTION private.can_answer_mail() IS 'Whether the signed-in member answers mail or forms: who may use the forms, every web developer, and whoever holds a mailbox while they may hold one. It decides who uploads the files of an answer into their own folder of mail-answer-files, and who reads the contacts of the cons through list_mail_organisations().';

GRANT ALL ON FUNCTION private.can_answer_mail() TO authenticated;