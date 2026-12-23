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

GRANT ALL ON FUNCTION public.list_answer_writers(bigint[]) TO authenticated;