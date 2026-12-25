// The costs as "Geld › Kosten" shows them: one year with its incomes and claims, and one event's costs over every year.
// Only Geld reads costs, incomes and every claim (RLS); the people come through money_people(), because only Leden may
// read the members table.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { ClaimRow } from '@/modules/money/data/claims';
import { COST_COLUMNS } from '@/modules/money/data/costs';
import type { CostRow } from '@/modules/money/data/costs';
import { moneyEventsQuery } from '@/modules/money/data/moneyEvents';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import { loadMoneyPeople } from '@/modules/money/data/moneyPeople';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';

const loadCostsOfYear = async (year: number) => {
	const supabase = getSupabase();
	const [costs, claims, overview] = await Promise.all([
		supabase
			.from('costs')
			.select(COST_COLUMNS)
			.gte('spent_on', `${year}-01-01`)
			.lte('spent_on', `${year}-12-31`)
			.order('spent_on', { ascending: false })
			.order('id', { ascending: false })
			.throwOnError(),
		supabase
			.from('expense_claims')
			.select('*')
			.in('status', ['open', 'approved'])
			.gte('receipt_date', `${year}-01-01`)
			.lte('receipt_date', `${year}-12-31`)
			.throwOnError(),
		supabase.rpc('year_overview', { target_year: year }, { get: true }).single().throwOnError(),
	]);
	const people = await loadMoneyPeople([
		...costs.data.map((cost) => cost.expense_claims?.member_id ?? null),
		...claims.data.map((claim) => claim.member_id),
	]);

	return {
		// The year these are of: while the next year loads, the page still shows this one.
		year,
		costs: costs.data,
		// The claims of the year that are open or approved, not paid yet: in the list, but in no total.
		pendingClaims: claims.data,
		people,
		receivedCents: overview.data.received_cents,
		claimsToPayCents: overview.data.claims_to_pay_cents,
	};
};

// One year for "Geld › Kosten", below the year switch: the costs with who claimed the paid claims among them, the
// claims of the year not paid yet (by the date on their receipt), and the year's incomes and claims still to pay for
// "Dit jaar". Switching the year keeps the year it showed until the next one has loaded.
export const costsOfYearQuery = (year: number) => queryOptions({
	queryKey: ['money', 'costs', year],
	queryFn: () => loadCostsOfYear(year),
	placeholderData: keepPreviousData,
});

// What the money page of one event loads: the event, the events a cost can be booked on, its costs over every year, its
// claims not paid yet, and who claimed them.
export type LoadedMoneyEventCosts = {
	event: MoneyEvent;
	// The events a cost can be booked on, for "Kosten toevoegen".
	events: Map<number, MoneyEvent>;
	costs: CostRow[];
	// The claims for the event that are open or approved, not paid yet: in the list, but not in "Samen".
	pendingClaims: ClaimRow[];
	people: Map<number, MoneyPerson>;
};

const loadMoneyEventCosts = async (eventId: number, client: QueryClient): Promise<LoadedMoneyEventCosts | null> => {
	const supabase = getSupabase();
	const [events, costs, claims] = await Promise.all([
		client.query(moneyEventsQuery()),
		supabase
			.from('costs')
			.select(COST_COLUMNS)
			.eq('event_id', eventId)
			.order('spent_on', { ascending: false })
			.order('id', { ascending: false })
			.throwOnError(),
		supabase
			.from('expense_claims')
			.select('*')
			.eq('event_id', eventId)
			.in('status', ['open', 'approved'])
			.throwOnError(),
	]);
	const event = events.get(eventId);

	if (!event) {
		return null;
	}

	return {
		event,
		events,
		costs: costs.data,
		pendingClaims: claims.data,
		people: await loadMoneyPeople([
			...costs.data.map((cost) => cost.expense_claims?.member_id ?? null),
			...claims.data.map((claim) => claim.member_id),
		]),
	};
};

// One event as Geld shows it, opened from its bar on "Kosten": every cost booked on it over all years and its claims
// not paid yet, with who claimed them; null when there is no such event. The events come from the list the pages of
// Geld share.
export const moneyEventCostsQuery = (eventId: number) => queryOptions({
	queryKey: ['money', 'event-costs', eventId],
	queryFn: ({ client }) => loadMoneyEventCosts(eventId, client),
});
