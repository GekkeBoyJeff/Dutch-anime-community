// What: loads what one event cost: the costs booked on it with who claimed a paid claim, the claims not paid yet, the
// names of who claimed, and the total; and finds the event before it of the same kind, to compare with.
// Why: the "Kosten" tab and "Na afloop" both show these numbers, in the shapes Geld's rows take (toCostRow,
// toClaimRow), and both compare with the event before (a con with the con before it). The event team reads the costs
// through RLS, and the claims through event_claims(), which leaves out the account number and the rejected claims; it
// may not read the claims or the members themselves.
// Use: const { costs, openClaims, totalCents } = await loadEventCosts(event.id); const previous = await
// loadPreviousEvent(event);

import type { EventRow } from '@/lib/loadEvents';
import type { ClaimSummary, CostRow } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

export type EventCosts = {
	costs: CostRow[];
	// The claims not paid yet (open, or approved and waiting to be paid): money that will go, but a claim only becomes
	// a cost once it is paid, so these are in no total.
	openClaims: ClaimSummary[];
	// Who claimed, by member id, for the line under a claim or a paid claim.
	people: Map<number, { name: string }>;
	// The costs added up, in cents.
	totalCents: number;
};

export const loadEventCosts = async (eventId: number): Promise<EventCosts> => {
	const supabase = getSupabase();
	const [costsResult, claimsResult] = await Promise.all([
		supabase.from('costs').select('*').eq('event_id', eventId).order('spent_on', { ascending: false }).order('id', { ascending: false }),
		supabase.rpc('event_claims', { target_event: eventId }),
	]);

	if (costsResult.error) {
		throw costsResult.error;
	}

	if (claimsResult.error) {
		throw claimsResult.error;
	}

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
export const loadPreviousEvent = async (event: EventRow): Promise<{ id: number; name: string } | null> => {
	const { data, error } = await getSupabase()
		.from('events')
		.select('id, name')
		.eq('kind', event.kind)
		.lt('starts_at', event.starts_at)
		.order('starts_at', { ascending: false })
		.limit(1)
		.maybeSingle();

	if (error) {
		throw error;
	}

	return data;
};
