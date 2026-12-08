// What: loads what the year overview shows for one year, as a query: the amount and event of each cost, the amount
// and kind of each income, and from year_overview() what was paid and received, the balance on 1 January, the balance
// now and the claims still to pay.
// Why: "Geld › Jaaroverzicht" shows it and prints it, below the year switch. DAC is no foundation yet, so there is no
// annual account: saldo on 1 January + received − paid = saldo now. Only Geld reads costs and incomes (RLS).
// Use: const yearOverview = useQuery(yearOverviewQuery(year));

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import type { IncomeKind } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// What the year overview shows for one year.
type LoadedYearOverview = {
	// The year this is: while the next year loads, the page still shows this one.
	year: number;
	costs: {
		event_id: number | null;
		amount_cents: number;
	}[];
	incomes: {
		kind: IncomeKind;
		amount_cents: number;
	}[];
	paidCents: number;
	receivedCents: number;
	startBalanceCents: number;
	// Whether the year has a balance on 1 January yet: saving one adds its row, or changes it.
	hasStartBalance: boolean;
	endBalanceCents: number;
	claimsToPayCents: number;
};

const loadYearOverview = async (year: number): Promise<LoadedYearOverview> => {
	const supabase = getSupabase();
	const [costsResult, incomesResult, overviewResult, startResult] = await Promise.all([
		supabase.from('costs').select('event_id, amount_cents').gte('spent_on', `${year}-01-01`).lte('spent_on', `${year}-12-31`),
		supabase.from('incomes').select('kind, amount_cents').gte('received_on', `${year}-01-01`).lte('received_on', `${year}-12-31`),
		supabase.rpc('year_overview', { target_year: year }).single(),
		supabase.from('money_years').select('year').eq('year', year).maybeSingle(),
	]);

	if (costsResult.error) {
		throw costsResult.error;
	}

	if (incomesResult.error) {
		throw incomesResult.error;
	}

	if (overviewResult.error) {
		throw overviewResult.error;
	}

	if (startResult.error) {
		throw startResult.error;
	}

	const overview = overviewResult.data;

	return {
		year,
		costs: costsResult.data,
		incomes: incomesResult.data,
		paidCents: overview.paid_cents,
		receivedCents: overview.received_cents,
		startBalanceCents: overview.start_balance_cents,
		hasStartBalance: Boolean(startResult.data),
		endBalanceCents: overview.end_balance_cents,
		claimsToPayCents: overview.claims_to_pay_cents,
	};
};

// One year under the key ['money', 'year-overview', year]. Switching the year keeps the year it showed until the next
// one has loaded.
export const yearOverviewQuery = (year: number) => queryOptions({
	queryKey: ['money', 'year-overview', year],
	queryFn: () => loadYearOverview(year),
	placeholderData: keepPreviousData,
});
