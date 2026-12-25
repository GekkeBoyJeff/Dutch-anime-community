// What an event cost, on its "Kosten" tab and in "Na afloop", in the shapes Geld's rows take. The event team reads the
// costs (RLS) and the claims through event_claims(), which leaves out the account number and the rejected claims; it
// may not read the claims or the members themselves. Changing a cost stays with Geld (src/modules/money/data/costs.ts).

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { EventRow } from '@/modules/events/data/events';
import type { ClaimSummary } from '@/modules/money/data/claims';
import type { CostRow } from '@/modules/money/data/costs';
import { moneyEventsQuery } from '@/modules/money/data/moneyEvents';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';

export type LoadedEventCosts = {
	costs: CostRow[];
	// The claims not paid yet (open, or approved and waiting to be paid): money that will go, but a claim only becomes
	// a cost once it is paid, so these are in no total.
	openClaims: ClaimSummary[];
	// Who claimed, by member id, for the line under a claim or a paid claim.
	people: Map<number, { name: string }>;
	// The costs added up, in cents.
	totalCents: number;
};

// The costs booked on one event, with who claimed a paid claim, the claims not paid yet, the names of who claimed, and
// the total.
export const loadEventCosts = async (eventId: number): Promise<LoadedEventCosts> => {
	const supabase = getSupabase();
	const [costsResult, claimsResult] = await Promise.all([
		supabase.from('costs').select('*').eq('event_id', eventId).order('spent_on', { ascending: false }).order('id', { ascending: false }).throwOnError(),
		// event_claims goes as a GET: the gateway and the Supabase client try a GET again when its connection breaks,
		// never a POST, and a load that fails after a save leaves the costs from before it on screen.
		supabase.rpc('event_claims', { target_event: eventId }, { get: true }).throwOnError(),
	]);

	const claims = claimsResult.data;
	// A paid claim is also a cost, which points at it; the claim says who claimed it.
	const costs = costsResult.data.map((cost) => {
		const claim = claims.find((each) => each.claim_id === cost.expense_claim_id);

		return {
			...cost,
			expense_claims: claim ? { member_id: claim.member_id } : null,
		};
	});
	const openClaims = claims
		.filter((claim) => claim.status !== 'paid')
		.map((claim) => ({
			id: claim.claim_id,
			event_id: eventId,
			member_id: claim.member_id,
			description: claim.description,
			amount_cents: claim.amount_cents,
			receipt_date: claim.receipt_date,
			status: claim.status,
		}));
	let totalCents = 0;

	for (const cost of costs) {
		totalCents += cost.amount_cents;
	}

	return {
		costs,
		openClaims,
		people: new Map(claims.map((claim) => [claim.member_id, { name: claim.name }])),
		totalCents,
	};
};

// The event of the same kind that started last before this one, or null for the first of its kind.
export const loadPreviousEvent = async (event: EventRow) => {
	const { data } = await getSupabase()
		.from('events')
		.select('id, name')
		.eq('kind', event.kind)
		.lt('starts_at', event.starts_at)
		.order('starts_at', { ascending: false })
		.limit(1)
		.maybeSingle()
		.throwOnError();

	return data;
};

// An event's "Kosten" tab once it has loaded.
type LoadedEventCostsTab = {
	costs: LoadedEventCosts;
	// The event before this one and what it cost, to compare with.
	previous?: {
		name: string;
		totalCents: number;
	};
	// Every event a cost can belong to, for the cost's panel.
	events: Map<number, MoneyEvent>;
};

const loadEventCostsTab = async (event: EventRow, client: QueryClient): Promise<LoadedEventCostsTab> => {
	const [costs, events, previousEvent] = await Promise.all([
		loadEventCosts(event.id),
		client.query(moneyEventsQuery()),
		loadPreviousEvent(event),
	]);

	if (!previousEvent) {
		return {
			costs,
			events,
		};
	}

	const previousCosts = await loadEventCosts(previousEvent.id);

	return {
		costs,
		previous: {
			name: previousEvent.name,
			totalCents: previousCosts.totalCents,
		},
		events,
	};
};

// The "Kosten" tab: the event's costs and claims, what the event before it of the same kind cost (a con compares with the
// con before it), and the events a cost can be booked on. The tab loads it beside the event, so a failure shows a retry
// in the tab only; a saved cost loads it again under 'events'.
// eslint-disable-next-line @tanstack/query/exhaustive-deps -- the key names the event; a save that changes it loads 'events' again
export const eventCostsTabQuery = (event: EventRow) => queryOptions({
	queryKey: ['events', event.id, 'costs'],
	queryFn: ({ client }) => loadEventCostsTab(event, client),
});
