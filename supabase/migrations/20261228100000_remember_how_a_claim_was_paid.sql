-- A paid claim remembers how it was paid: in cash, or to the account number it had then. Until now the dashboard worked
-- that out from whether the claim still held an account number, and the nightly clean-up (remove_expired_data, step 9)
-- rightly empties the account number of every paid claim once the money went: from the next day a claim paid to an
-- account said "contant", in Geld and to the member it was paid to. Now mark_expense_claims_paid writes it down at the
-- moment it marks a claim paid, by the same test its notification already goes by, and the clean-up stays as it is.
--   1. The column paid_in_cash, empty while a claim is not paid. A check holds that a claim has it exactly when it is
--      paid, as paid_at.
--   2. Every claim that is paid already gets it from what the claim itself still holds: whether it has an account
--      number.
--   3. mark_expense_claims_paid fills it in.
-- No grant changes; the comment on the column says who reads and writes it.

alter table public.expense_claims add column paid_in_cash boolean;

-- A guess, acceptable only because every claim stored now is test data: a paid claim the clean-up already passed has
-- lost its account number, so it counts as paid in cash.
update public.expense_claims set paid_in_cash = iban is null where status = 'paid';

alter table public.expense_claims
	add constraint expense_claims_paid_in_cash_when_paid check ((status = 'paid') = (paid_in_cash is not null));

comment on column public.expense_claims.paid_in_cash is
	'How a paid claim was paid: true in cash, false to the account number it had. mark_expense_claims_paid sets it at the moment it marks the claim paid, from whether the claim had an account number then, and a claim that is not paid has none (expense_claims_paid_in_cash_when_paid). It is stored because the account number does not stay: the nightly clean-up removes it from a paid claim, after which the claim could no longer say how it was paid. A member reads it with their own claim and Geld with every claim; no member writes it, because it is in no insert or update grant.';

create or replace function public.mark_expense_claims_paid(target_claims bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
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
$$;
