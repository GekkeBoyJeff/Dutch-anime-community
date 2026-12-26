-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.decide_withdrawal (
  target_withdrawal bigint,
  remove            boolean,
  answer            text    DEFAULT NULL::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	request public.roster_withdrawals;
	own_staff public.staff;
	event_name text;
	answer_text text := nullif(trim(decide_withdrawal.answer), '');
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'decide_withdrawal: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into request from public.roster_withdrawals where id = target_withdrawal for update;

	if request.id is null or request.status <> 'open' then
		raise exception 'decide_withdrawal: no open request' using errcode = 'no_data_found';
	end if;

	select * into own_staff from public.staff where id = request.staff_id;
	select name into event_name from public.events where id = own_staff.event_id;
	perform 1 from public.events where id = own_staff.event_id for update;

	if remove then
		delete from public.roster_entries as entry
		using public.blocks as block
		where block.id = entry.block_id
			and entry.staff_id = request.staff_id
			and block.starts_at >= request.starts_at
			and block.ends_at <= request.ends_at
			and block.starts_at > now();
	end if;

	update public.roster_withdrawals
	set status = case when remove then 'removed' else 'kept' end::public.withdrawal_status,
		answer = answer_text,
		decided_at = now(),
		decided_by = private.current_member_id()
	where id = target_withdrawal;

	if own_staff.member_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			own_staff.member_id,
			'events',
			case when remove then 'Je staat er niet meer in' else 'Je blijft ingedeeld' end,
			private.dutch_time_span(request.starts_at, request.ends_at) || ' · ' || event_name || coalesce(' · “' || answer_text || '”', ''),
			private.my_blocks_url(own_staff.event_id)
		);
	end if;
end;
$function$;

GRANT ALL ON FUNCTION public.decide_withdrawal(bigint, boolean, text) TO authenticated;