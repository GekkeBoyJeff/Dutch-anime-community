// What: loads the claims "Geld" works with (open, approved and paid; a rejected one is done and only its member follows
// it), each with the name of its event and of who claimed it, and the people they point at, as a query. It also gives
// the columns and the shape of one claim, which a claim's own page loads the same way.
// Why: "Geld › Declaraties" shows them in three lists. Only Geld reads every claim (RLS); the people come through
// money_people(), because only Leden may read the members table.
// Use: const claims = useQuery(claimsQuery()); .select(CLAIM_COLUMNS); toMoneyClaim(row, people);

import { queryOptions } from '@tanstack/react-query';

import { loadMoneyPeople } from '@/lib/loadMoney';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// The columns to select for a claim: the claim, and the name of its event.
export const CLAIM_COLUMNS = '*, events (name)';

// A claim as the database gives it with CLAIM_COLUMNS.
type ClaimWithEvent = ClaimRow & {
	events: { name: string } | null;
};

// A claim as Geld shows it: the row, with what it was for ("Dutch Comic Con winter", "Algemeen") and who claimed it.
export type MoneyClaim = ClaimRow & {
	eventName: string;
	claimantName: string;
};

// Everything "Declaraties" shows.
type LoadedClaims = {
	claims: MoneyClaim[];
	// Who claimed and who decided.
	people: Map<number, MoneyPerson>;
};

// A claim for no event, or for one the viewer may not read, is for "Algemeen"; a claim whose member is gone is of
// "Verwijderd lid".
export const toMoneyClaim = ({ events, ...claim }: ClaimWithEvent, people: Map<number, MoneyPerson>): MoneyClaim => ({
	...claim,
	eventName: events?.name ?? 'Algemeen',
	claimantName: people.get(claim.member_id)?.name ?? 'Verwijderd lid',
});

const loadClaims = async (): Promise<LoadedClaims> => {
	const { data, error } = await getSupabase()
		.from('expense_claims')
		.select(CLAIM_COLUMNS)
		.in('status', ['open', 'approved', 'paid'])
		.order('submitted_at', { ascending: false });

	if (error) {
		throw error;
	}

	const people = await loadMoneyPeople(data.flatMap((claim) => [claim.member_id, claim.decided_by]));

	return {
		claims: data.map((claim) => toMoneyClaim(claim, people)),
		people,
	};
};

// The claims under the key ['money', 'claims'], so every save in Geld loads them again.
export const claimsQuery = () => queryOptions({
	queryKey: ['money', 'claims'],
	queryFn: loadClaims,
});
