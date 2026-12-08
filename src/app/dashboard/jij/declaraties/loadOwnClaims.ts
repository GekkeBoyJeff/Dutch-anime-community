// What: loads the claims of whoever is signed in, newest first, as the page shows them: what they still get, what was
// paid out this year, and each claim with the event it was for and where it stands; as a query.
// Why: "Jij › Declaraties" shows them, and a new claim ("Jij › Declaraties › Nieuw") loads them again. Filtered on the
// member's own id: with access to "Geld" the same select would return everyone's claims.
// Use: const claims = useQuery(ownClaimsQuery(own.id));

import { queryOptions } from '@tanstack/react-query';

import { CLAIM_STATUSES, loadMoneyEvents } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import type { TagTone } from '@/materials/basics/Tag/Tag';

// One claim in the list.
type OwnClaimItem = {
	id: number;
	description: string;
	// The event it was for, or "Algemeen".
	eventName: string;
	// Where it stands, as its tag ("Open", "Betaald").
	status: {
		label: string;
		tone: TagTone;
	};
};

// The signed-in member's claims, with the two totals above them.
type OwnClaims = {
	// What is open or approved, so still to be paid to them, in cents.
	toReceiveCents: number;
	// What was paid out to them this calendar year, in cents.
	paidThisYearCents: number;
	items: OwnClaimItem[];
};

const loadOwnClaims = async (memberId: number): Promise<OwnClaims> => {
	const [claimsResult, events] = await Promise.all([
		getSupabase()
			.from('expense_claims')
			.select('*')
			.eq('member_id', memberId)
			.order('submitted_at', { ascending: false }),
		loadMoneyEvents(),
	]);

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	const thisYear = new Date().getFullYear();
	let toReceiveCents = 0;
	let paidThisYearCents = 0;

	for (const claim of claimsResult.data) {
		if (claim.status === 'open' || claim.status === 'approved') {
			toReceiveCents += claim.amount_cents;
		}

		if (claim.status === 'paid' && claim.paid_at && new Date(claim.paid_at).getFullYear() === thisYear) {
			paidThisYearCents += claim.amount_cents;
		}
	}

	return {
		toReceiveCents,
		paidThisYearCents,
		items: claimsResult.data.map((claim) => ({
			id: claim.id,
			description: claim.description,
			eventName: claim.event_id === null ? 'Algemeen' : events.get(claim.event_id)?.name ?? 'Algemeen',
			status: CLAIM_STATUSES[claim.status],
		})),
	};
};

// The claims under the key ['me', 'claims'], which a new claim loads again; one claim's own key starts with it too.
export const ownClaimsQuery = (memberId: number) => queryOptions({
	queryKey: ['me', 'claims'],
	queryFn: () => loadOwnClaims(memberId),
});
