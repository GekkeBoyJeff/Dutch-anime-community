// What: loads what one event cost: the costs booked on it, its claims, the claims not paid yet and the total.
// Why: the "Kosten" tab, "Na afloop" and "Geld › Kosten" all show these numbers. The event team reads the costs through
// RLS, and the claims through event_claims(), which leaves out the account number and the rejected claims.
// Use: const { costs, openClaims, totalCents } = await loadEventCosts(event.id);

import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

export type EventCost = Database['public']['Tables']['costs']['Row'];
export type EventClaim = Database['public']['Functions']['event_claims']['Returns'][number];

export type EventCosts = {
	costs: EventCost[];
	// Every claim that is not rejected. A paid one is also one of the costs (its cost points at it).
	claims: EventClaim[];
	// The claims not paid yet (open, or approved and waiting to be paid): money that will go, but a claim only becomes
	// a cost once it is paid, so these are in no total.
	openClaims: EventClaim[];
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

	const costs = costsResult.data;
	const claims = claimsResult.data;
	const openClaims = claims.filter((claim) => claim.status !== 'paid');
	let totalCents = 0;

	for (const cost of costs) {
		totalCents += cost.amount_cents;
	}

	return {
		costs,
		claims,
		openClaims,
		totalCents,
	};
};
