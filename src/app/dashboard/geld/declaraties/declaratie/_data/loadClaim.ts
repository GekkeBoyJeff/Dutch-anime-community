// What: loads one claim for "Geld" with the event it was for and who claimed, decided and paid it, as a query; null
// when there is no such claim, or when the viewer may not see it.
// Why: a claim's own page in "Geld › Declaraties" shows it, in the same shape as the claims list (toMoneyClaim). Only
// Geld reads every claim (RLS); the people come through money_people(), because only Leden may read the members table.
// Use: const claim = useQuery(claimQuery(claimId));

import { queryOptions } from '@tanstack/react-query';

import { loadMoneyPeople } from '@/lib/loadMoney';
import type { MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

import { CLAIM_COLUMNS, toMoneyClaim } from '../../_data/loadClaims';
import type { MoneyClaim } from '../../_data/loadClaims';

// Everything the page shows about one claim.
type LoadedClaim = {
	claim: MoneyClaim;
	// Who claimed, decided and paid it, for its steps.
	people: Map<number, MoneyPerson>;
};

const loadClaim = async (claimId: number): Promise<LoadedClaim | null> => {
	const { data, error } = await getSupabase()
		.from('expense_claims')
		.select(CLAIM_COLUMNS)
		.eq('id', claimId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!data) {
		return null;
	}

	const people = await loadMoneyPeople([data.member_id, data.decided_by, data.paid_by]);

	return {
		claim: toMoneyClaim(data, people),
		people,
	};
};

// One claim under the key ['money', 'claims', id], inside the claims' key, so every save in Geld loads it again too.
export const claimQuery = (claimId: number) => queryOptions({
	queryKey: ['money', 'claims', claimId],
	queryFn: () => loadClaim(claimId),
});
