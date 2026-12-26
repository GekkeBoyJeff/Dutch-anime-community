-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_mail_readers (
  target_mailbox_id      bigint,
  target_conversation_id bigint,
  title                  text,
  body                   text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	form_id bigint;
	recipient_ids bigint[];
begin
	select form_message_id into form_id from public.mail_conversations where id = target_conversation_id;

	select array_agg(holder.member_id) into recipient_ids
	from public.mailbox_holders as holder
	where holder.mailbox_id = target_mailbox_id and private.may_hold_mailbox(holder.member_id);

	if form_id is not null then
		select array_agg(member.id) into recipient_ids
		from public.members as member
		where member.id = any (coalesce(recipient_ids, '{}')) or private.may_use_forms(member.id);
	elsif recipient_ids is null then
		select array_agg(held.member_id) into recipient_ids
		from public.member_internal_roles as held
		where held.internal_role = 'web_developer';
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		recipient_id,
		'mail',
		notify_mail_readers.title,
		notify_mail_readers.body,
		case
			when form_id is null then '/dashboard/berichten/mail/?id=' || target_conversation_id
			else '/dashboard/berichten/?id=' || form_id
		end
	from unnest(recipient_ids) as recipient_id;
end;
$function$;