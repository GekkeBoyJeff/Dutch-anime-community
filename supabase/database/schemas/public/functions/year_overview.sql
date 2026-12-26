-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.year_overview (
  target_year integer
)
  RETURNS TABLE (
    start_balance_cents bigint,
    received_cents      bigint,
    paid_cents          bigint,
    end_balance_cents   bigint,
    claims_to_pay_cents bigint
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	with totals as (
		select
			coalesce((select money_year.start_balance_cents from public.money_years as money_year where money_year.year = target_year), 0)::bigint as start_balance,
			coalesce((select sum(income.amount_cents) from public.incomes as income where extract(year from income.received_on) = target_year), 0)::bigint as received,
			coalesce((
				select sum(cost.amount_cents)
				from public.costs as cost
				where extract(year from cost.spent_on) = target_year and (select private.access_level('money')) <> 'none'
			), 0)::bigint as paid,
			coalesce((select sum(claim.amount_cents) from public.expense_claims as claim where claim.status = 'approved'), 0)::bigint as to_pay
	)
	select start_balance, received, paid, start_balance + received - paid, to_pay
	from totals;
$function$;

COMMENT ON FUNCTION public.year_overview(integer) IS 'The money of one year for Geld. Security invoker: it reads through the policies, and the costs count only for whoever may open Geld, because the event team reads the costs of events too and would otherwise see them added up as paid.';

GRANT ALL ON FUNCTION public.year_overview(integer) TO authenticated;