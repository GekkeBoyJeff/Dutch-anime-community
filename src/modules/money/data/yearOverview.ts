// The year overview of "Geld › Jaaroverzicht". DAC is no foundation yet, so there is no annual account: the balance
// on 1 January + received − paid = the balance now. Only Geld reads costs and incomes and sets a balance (RLS).

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Enums } from '@/types/database.types';

// The balance to save: for which year, in cents, and whether that year has one already.
type StartBalance = {
	year: number;
	cents: number;
	hasStartBalance: boolean;
};

// A year's overview once it has loaded, as "Geld › Jaaroverzicht" draws it.
export type LoadedYearOverview = {
	year: number;
	costs: {
		event_id: number | null;
		amount_cents: number;
	}[];
	incomes: {
		kind: Enums<'income_kind'>;
		amount_cents: number;
	}[];
	paidCents: number;
	receivedCents: number;
	startBalanceCents: number;
	hasStartBalance: boolean;
	endBalanceCents: number;
	claimsToPayCents: number;
};

const loadYearOverview = async (year: number): Promise<LoadedYearOverview> => {
	const supabase = getSupabase();
	const [costs, incomes, overview, start] = await Promise.all([
		supabase.from('costs').select('event_id, amount_cents').gte('spent_on', `${year}-01-01`).lte('spent_on', `${year}-12-31`).throwOnError(),
		supabase.from('incomes').select('kind, amount_cents').gte('received_on', `${year}-01-01`).lte('received_on', `${year}-12-31`).throwOnError(),
		supabase.rpc('year_overview', { target_year: year }, { get: true }).single().throwOnError(),
		supabase.from('money_years').select('year').eq('year', year).maybeSingle().throwOnError(),
	]);

	return {
		// The year this is: while the next year loads, the page still shows this one.
		year,
		costs: costs.data,
		incomes: incomes.data,
		paidCents: overview.data.paid_cents,
		receivedCents: overview.data.received_cents,
		startBalanceCents: overview.data.start_balance_cents,
		// Whether the year has a balance on 1 January yet: saving one adds its row, or changes it.
		hasStartBalance: Boolean(start.data),
		endBalanceCents: overview.data.end_balance_cents,
		claimsToPayCents: overview.data.claims_to_pay_cents,
	};
};

// What the overview shows and prints for one year, below the year switch: the amount and event of each cost, the
// amount and kind of each income, and from year_overview() what was paid and received, the balance on 1 January, the
// balance now and the claims still to pay. Switching the year keeps the year it showed until the next one has loaded.
export const yearOverviewQuery = (year: number) => queryOptions({
	queryKey: ['money', 'year-overview', year],
	queryFn: () => loadYearOverview(year),
	placeholderData: keepPreviousData,
});

// Sets the balance on 1 January of a year: "Saldo op 1 januari aanpassen". A year without a balance gets a new row,
// otherwise the row changes.
export const useSaveStartBalance = () => useSave({
	save: (balance: StartBalance) => (balance.hasStartBalance
		? getSupabase().from('money_years').update({ start_balance_cents: balance.cents }).eq('year', balance.year).throwOnError()
		: getSupabase().from('money_years').insert({
			year: balance.year,
			start_balance_cents: balance.cents,
		}).throwOnError()),
	success: 'Opgeslagen.',
	failure: 'Niet opgeslagen. Probeer het opnieuw.',
	refresh: [['money']],
});
