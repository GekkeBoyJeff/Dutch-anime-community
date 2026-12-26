-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.reject_expense_claim (
  target_claim bigint,
  reason       text,
  message      text   DEFAULT NULL::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	claim public.expense_claims;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'reject_expense_claim: only Geld rejects claims' using errcode = 'insufficient_privilege';
	end if;

	select * into claim from public.expense_claims where id = target_claim for update;

	if claim.id is null or claim.status not in ('open', 'approved') then
		raise exception 'reject_expense_claim: claim % cannot be rejected', target_claim using errcode = 'check_violation';
	end if;

	if claim.member_id = private.current_member_id() then
		raise exception 'reject_expense_claim: nobody decides on their own claim' using errcode = 'insufficient_privilege';
	end if;

	update public.expense_claims
	set
		status = 'rejected',
		decided_by = private.current_member_id(),
		decided_at = now(),
		rejection_reason = trim(reason),
		rejection_message = clean_message
	where id = target_claim;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		claim.member_id,
		'expense_claims',
		'Je declaratie is afgekeurd',
		private.first_name(private.current_member_id()) || ': “' || coalesce(clean_message, trim(reason)) || '”',
		'/dashboard/jij/declaraties/declaratie/?id=' || claim.id
	);
end;
$function$;

COMMENT ON FUNCTION public.reject_expense_claim(bigint,text,text) IS 'Rejects an open or approved claim with a reason, for Geld with edit access, and never your own claim. Security definer because nobody may update a claim directly.';

GRANT ALL ON FUNCTION public.reject_expense_claim(bigint, text, text) TO authenticated;