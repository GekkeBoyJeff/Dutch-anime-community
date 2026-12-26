-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.approve_expense_claim (
  target_claim bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	claim public.expense_claims;
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'approve_expense_claim: only Geld approves claims' using errcode = 'insufficient_privilege';
	end if;

	select * into claim from public.expense_claims where id = target_claim for update;

	if claim.id is null or claim.status <> 'open' then
		raise exception 'approve_expense_claim: claim % is not open', target_claim using errcode = 'check_violation';
	end if;

	if claim.member_id = private.current_member_id() then
		raise exception 'approve_expense_claim: nobody decides on their own claim' using errcode = 'insufficient_privilege';
	end if;

	update public.expense_claims
	set status = 'approved', decided_by = private.current_member_id(), decided_at = now()
	where id = target_claim;
end;
$function$;

COMMENT ON FUNCTION public.approve_expense_claim(bigint) IS 'Approves an open claim, for Geld with edit access; nobody decides on their own claim, so someone else with Geld does. Security definer because nobody may update a claim directly; the checks here are the rules.';

GRANT ALL ON FUNCTION public.approve_expense_claim(bigint) TO authenticated;