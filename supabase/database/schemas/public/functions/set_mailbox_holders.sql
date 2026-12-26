-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.set_mailbox_holders (
  target_mailbox_id bigint,
  holder_ids        bigint[]
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	chosen_ids bigint[] := coalesce(set_mailbox_holders.holder_ids, '{}');
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer gives a mailbox to someone' using errcode = '42501';
	end if;

	if not exists (select 1 from public.mailboxes where id = set_mailbox_holders.target_mailbox_id) then
		raise exception 'No such mailbox' using errcode = 'P0002';
	end if;

	if exists (select 1 from unnest(chosen_ids) as chosen (member_id) where not private.may_hold_mailbox(chosen.member_id)) then
		raise exception 'Only a member who may hold a mailbox is given one' using errcode = '42501';
	end if;

	delete from public.mailbox_holders as holder
	where holder.mailbox_id = set_mailbox_holders.target_mailbox_id and holder.member_id <> all (chosen_ids);

	insert into public.mailbox_holders (mailbox_id, member_id)
	select distinct set_mailbox_holders.target_mailbox_id, chosen.member_id
	from unnest(chosen_ids) as chosen (member_id)
	on conflict do nothing;
end;
$function$;

COMMENT ON FUNCTION public.set_mailbox_holders(bigint,bigint[]) IS 'Sets who holds a mailbox, all at once, for a web developer only and only with members who may hold a mailbox. Security definer because the browser has no write grant on mailbox_holders.';

GRANT ALL ON FUNCTION public.set_mailbox_holders(bigint, bigint[]) TO authenticated;