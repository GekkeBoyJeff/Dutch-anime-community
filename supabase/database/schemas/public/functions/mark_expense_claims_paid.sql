-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.mark_expense_claims_paid (
  target_claims bigint[]
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	claim public.expense_claims;
	marked integer := 0;
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'mark_expense_claims_paid: only Geld pays claims' using errcode = 'insufficient_privilege';
	end if;

	for claim in
		select * from public.expense_claims where id = any (target_claims) order by id for update
	loop
		if claim.status <> 'approved' then
			raise exception 'mark_expense_claims_paid: claim % is not approved', claim.id using errcode = 'check_violation';
		end if;

		update public.expense_claims
		set status = 'paid', paid_by = private.current_member_id(), paid_at = now(), paid_in_cash = claim.iban is null
		where id = claim.id;

		insert into public.costs (event_id, description, amount_cents, spent_on, expense_claim_id, created_by)
		values (claim.event_id, claim.description, claim.amount_cents, claim.receipt_date, claim.id, private.current_member_id());

		insert into public.notifications (member_id, kind, title, body, href)
		values (
			claim.member_id,
			'expense_claims',
			'Je declaratie is betaald',
			case
				when claim.iban is null then private.format_euros(claim.amount_cents) || ' voor ' || claim.description || ', contant.'
				else private.format_euros(claim.amount_cents) || ' voor ' || claim.description || ' staat op je rekening.'
			end,
			'/dashboard/jij/declaraties/declaratie/?id=' || claim.id
		);

		marked := marked + 1;
	end loop;

	if marked <> coalesce(cardinality(target_claims), 0) then
		raise exception 'mark_expense_claims_paid: not every claim was found' using errcode = 'no_data_found';
	end if;

	return marked;
end;
$function$;

COMMENT ON FUNCTION public.mark_expense_claims_paid(bigint[]) IS 'Marks approved claims as paid, for Geld with edit access, all or nothing; each becomes a cost at that moment, never earlier. Paying your own approved claim is allowed: someone else approved it. Security definer because nobody may update a claim or write that cost directly.';

GRANT ALL ON FUNCTION public.mark_expense_claims_paid(bigint[]) TO authenticated;