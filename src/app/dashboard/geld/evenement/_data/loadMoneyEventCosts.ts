// What: loads one event as Geld shows it: the event, every cost booked on it over all years, its claims that are not
// paid yet with who claimed them, and the events a cost can be booked on, as a query; null when there is no such
// event.
// Why: "Geld › Kosten" › one event shows them, opened from the event's bar on "Kosten". Only Geld reads every cost and
// claim (RLS); the people come through money_people(), because only Leden may read the members table.
// Use: const eventCosts = useQuery(moneyEventCostsQuery(eventId));

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { COST_COLUMNS, loadMoneyPeople, moneyEventsQuery } from '@/lib/loadMoney';
import type { ClaimRow, CostRow, MoneyEvent, MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// Everything the page shows about one event's money.
type MoneyEventCosts = {
	event: MoneyEvent;
	// The events a cost can be booked on, for "Kosten toevoegen".
	events: Map<number, MoneyEvent>;
	costs: CostRow[];
	// The claims for the event that are open or approved, not paid yet: in the list, but not in "Samen".
	pendingClaims: ClaimRow[];
	people: Map<number, MoneyPerson>;
};

const loadMoneyEventCosts = async (eventId: number, client: QueryClient): Promise<MoneyEventCosts | null> => {
	const supabase = getSupabase();
	const [events, costsResult, claimsResult] = await Promise.all([
		client.fetchQuery(moneyEventsQuery()),
		supabase
			.from('costs')
			.select(COST_COLUMNS)
			.eq('event_id', eventId)
			.order('spent_on', { ascending: false })
			.order('id', { ascending: false }),
		supabase
			.from('expense_claims')
			.select('*')
			.eq('event_id', eventId)
			.in('status', ['open', 'approved']),
	]);

	if (costsResult.error) {
		throw costsResult.error;
	}

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	const event = events.get(eventId);

	if (!event) {
		return null;
	}

	return {
		event,
		events,
		costs: costsResult.data,
		pendingClaims: claimsResult.data,
		people: await loadMoneyPeople([
			...costsResult.data.map((cost) => cost.expense_claims?.member_id ?? null),
			...claimsResult.data.map((claim) => claim.member_id),
		]),
	};
};

// One event's costs under the key ['money', 'event-costs', eventId]. The events come from the list the pages of Geld
// share.
export const moneyEventCostsQuery = (eventId: number) => queryOptions({
	queryKey: ['money', 'event-costs', eventId],
	queryFn: ({ client }) => loadMoneyEventCosts(eventId, client),
});
