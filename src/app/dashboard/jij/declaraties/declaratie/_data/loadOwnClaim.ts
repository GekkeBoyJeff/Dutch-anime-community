// What: loads one claim of whoever is signed in, with the event it was for, who decided on it and paid it, and the
// treasurer's name, as a query; null when it is not one of theirs.
// Why: "Jij › Declaraties" › one claim shows it. RLS gives a member only their own; "Geld" would get anyone's, but this
// page is for your own, so it filters on the member's id and a claim of someone else counts as missing.
// Use: const claim = useQuery(ownClaimQuery(claimId, own.id));

import { queryOptions } from '@tanstack/react-query';

import { loadMoneyPeople } from '@/lib/loadMoney';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// Everything the page shows about one of your own claims.
type OwnClaim = {
	claim: ClaimRow;
	eventName: string;
	// Who decided on it and who paid it, for "Afgekeurd door Eva".
	people: Map<number, MoneyPerson>;
	// The treasurer's first name, for "Eva kijkt ernaar".
	treasurerName?: string;
};

const loadOwnClaim = async (claimId: number, memberId: number): Promise<OwnClaim | null> => {
	const supabase = getSupabase();
	const [claimResult, treasurerResult] = await Promise.all([
		supabase.from('expense_claims').select('*, events (name)').eq('id', claimId).eq('member_id', memberId).maybeSingle(),
		supabase.rpc('treasurer_name'),
	]);

	if (claimResult.error) {
		throw claimResult.error;
	}

	if (treasurerResult.error) {
		throw treasurerResult.error;
	}

	if (!claimResult.data) {
		return null;
	}

	const { events, ...claim } = claimResult.data;

	return {
		claim,
		// A claim for no event, or for one the member may not read, is for "Algemeen".
		eventName: events?.name ?? 'Algemeen',
		people: await loadMoneyPeople([claim.decided_by, claim.paid_by]),
		treasurerName: treasurerResult.data ?? undefined,
	};
};

// One claim under the key ['me', 'claims', id], inside the claims' key, so a new claim loads it again too.
export const ownClaimQuery = (claimId: number, memberId: number) => queryOptions({
	queryKey: ['me', 'claims', claimId],
	queryFn: () => loadOwnClaim(claimId, memberId),
});
