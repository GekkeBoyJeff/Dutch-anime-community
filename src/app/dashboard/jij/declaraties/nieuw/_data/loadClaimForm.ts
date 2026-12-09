// What: loads what the form for a new claim starts from: the events to pick from, the treasurer's name, and the form
// itself, empty or, for "opnieuw indienen", filled in from the member's rejected claim; as a query.
// Why: "Jij › Declaraties › Nieuw" shows it. Only the member's own claim fills it in: RLS, and the filter on their id.
// Use: const form = useQuery(claimFormQuery(againId, own.id));

import { queryOptions } from '@tanstack/react-query';

import { getDutchDay } from '@/lib/formatDates';
import { loadMoneyEvents } from '@/lib/loadMoney';
import type { MoneyEvent } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// The form, as it is typed.
export type ClaimDraft = {
	euros: number | null;
	eventId: string;
	description: string;
	receiptDate: string;
	iban: string;
	accountHolder: string;
};

// What the form starts from: the events to pick from, the treasurer, and the form itself.
type ClaimForm = {
	events: MoneyEvent[];
	treasurerName?: string;
	draft: ClaimDraft;
};

// "Algemeen" in the select: a claim for no event.
export const GENERAL = 'general';

const loadClaimForm = async (againId: number | undefined, memberId: number): Promise<ClaimForm> => {
	const supabase = getSupabase();
	const [treasurerResult, events] = await Promise.all([
		supabase.rpc('treasurer_name'),
		loadMoneyEvents(),
	]);

	if (treasurerResult.error) {
		throw treasurerResult.error;
	}

	// An empty form, dated today.
	const form: ClaimForm = {
		events: [...events.values()],
		treasurerName: treasurerResult.data ?? undefined,
		draft: {
			euros: null,
			eventId: GENERAL,
			description: '',
			receiptDate: getDutchDay(new Date()),
			iban: '',
			accountHolder: '',
		},
	};

	if (againId === undefined) {
		return form;
	}

	const { data: claim, error } = await supabase
		.from('expense_claims')
		.select('*')
		.eq('id', againId)
		.eq('member_id', memberId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!claim) {
		return form;
	}

	return {
		...form,
		draft: {
			euros: claim.amount_cents / 100,
			eventId: claim.event_id === null ? GENERAL : String(claim.event_id),
			description: claim.description,
			receiptDate: claim.receipt_date,
			iban: claim.iban ?? '',
			accountHolder: claim.account_holder ?? '',
		},
	};
};

// The form under the key ['me', 'claim-form', againId], one for a new claim and one per rejected claim sent again.
export const claimFormQuery = (againId: number | undefined, memberId: number) => queryOptions({
	queryKey: ['me', 'claim-form', againId],
	queryFn: () => loadClaimForm(againId, memberId),
});
