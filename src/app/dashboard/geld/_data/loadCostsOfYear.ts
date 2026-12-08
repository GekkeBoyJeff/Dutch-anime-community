// What: loads what "Kosten" shows for one year, as a query: the costs, with who claimed the paid claims among them; the
// claims of the year that are not paid yet, by the date on their receipt; and the year's incomes and the claims still
// to pay for "Dit jaar".
// Why: "Geld › Kosten" shows them as bars, four numbers and a list, below the year switch. Only Geld reads costs,
// incomes and every claim (RLS); the people come through money_people(), because only Leden may read the members table.
// Use: const costsOfYear = useQuery(costsOfYearQuery(year));

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { COST_COLUMNS, loadMoneyPeople } from '@/lib/loadMoney';
import type { ClaimRow, CostRow, MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// What "Kosten" shows for one year.
type LoadedCostsOfYear = {
	// The year these are of: while the next year loads, the page still shows this one.
	year: number;
	costs: CostRow[];
	// The claims of the year that are open or approved, not paid yet: in the list, but in no total.
	pendingClaims: ClaimRow[];
	people: Map<number, MoneyPerson>;
	receivedCents: number;
	claimsToPayCents: number;
};

const loadCostsOfYear = async (year: number): Promise<LoadedCostsOfYear> => {
	const supabase = getSupabase();
	const [costsResult, claimsResult, overviewResult] = await Promise.all([
		supabase
			.from('costs')
			.select(COST_COLUMNS)
			.gte('spent_on', `${year}-01-01`)
			.lte('spent_on', `${year}-12-31`)
			.order('spent_on', { ascending: false })
			.order('id', { ascending: false }),
		supabase
			.from('expense_claims')
			.select('*')
			.in('status', ['open', 'approved'])
			.gte('receipt_date', `${year}-01-01`)
			.lte('receipt_date', `${year}-12-31`),
		supabase.rpc('year_overview', { target_year: year }).single(),
	]);

	if (costsResult.error) {
		throw costsResult.error;
	}

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	if (overviewResult.error) {
		throw overviewResult.error;
	}

	const people = await loadMoneyPeople([
		...costsResult.data.map((cost) => cost.expense_claims?.member_id ?? null),
		...claimsResult.data.map((claim) => claim.member_id),
	]);

	return {
		year,
		costs: costsResult.data,
		pendingClaims: claimsResult.data,
		people,
		receivedCents: overviewResult.data.received_cents,
		claimsToPayCents: overviewResult.data.claims_to_pay_cents,
	};
};

// One year under the key ['money', 'costs', year]. Switching the year keeps the year it showed until the next one has
// loaded.
export const costsOfYearQuery = (year: number) => queryOptions({
	queryKey: ['money', 'costs', year],
	queryFn: () => loadCostsOfYear(year),
	placeholderData: keepPreviousData,
});
