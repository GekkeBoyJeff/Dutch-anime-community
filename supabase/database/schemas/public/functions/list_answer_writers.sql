-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_answer_writers (
  member_ids bigint[]
)
  RETURNS TABLE (
    id   bigint,
    name text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where member.id = any (list_answer_writers.member_ids)
		and exists (
			select 1
			from public.mail_messages as answer
			where answer.sent_by = member.id
				and answer.direction = 'out'
				and (
					private.can_use_mailbox(answer.mailbox_id)
					or (answer.form_message_id is not null and private.can_use_forms())
				)
		);
$function$;

COMMENT ON FUNCTION public.list_answer_writers(bigint[]) IS 'The name of each given member who wrote an answer the caller may read: one in a mailbox they may use, or an answer to a form for who may use the forms. Nobody else, so it names no member the caller has no answer of; of the members table only Leden and Beheer read every row.';

GRANT ALL ON FUNCTION public.list_answer_writers(bigint[]) TO authenticated;