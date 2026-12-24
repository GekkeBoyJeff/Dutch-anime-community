// The signed-in member's own expense claims, on "Jij › Declaraties" and "Start": the list with its totals, one claim,
// the form for a new one, and sending it. RLS gives a member only their own claims; every select also filters on the
// member's id, because with access to "Geld" the same select would return everyone's. The treasurer gets a notification
// from a trigger in the database.

import { StorageApiError } from '@supabase/supabase-js';
import { queryOptions, type QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { removeReceipt, uploadReceipt } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { getDutchDay } from '@/lib/formatDates';
import { moneyEventsQuery } from '@/modules/money/data/moneyEvents';
import { loadMoneyPeople } from '@/modules/money/data/moneyPeople';
import { CLAIM_STATUSES } from '@/modules/money/lib/describeClaim';
import { GENERAL } from '@/modules/money/lib/describeCost';

// The form, as it is typed.
export type ClaimDraft = {
	euros: number | null;
	eventId: string;
	description: string;
	receiptDate: string;
	iban: string;
	accountHolder: string;
};

// A claim as the form sends it, checked and cleaned up.
type NewClaim = {
	// The member's id: the folder of their receipts.
	memberId: number;
	// The photo or pdf of the receipt.
	receipt: File;
	// The event it was for; null for "Algemeen".
	eventId: number | null;
	description: string;
	amountCents: number;
	receiptDate: string;
	// The account to pay it to; null to agree on it with the treasurer.
	iban: string | null;
	accountHolder: string | null;
};

const loadOwnClaims = async (client: QueryClient, ownMemberId: number) => {
	const [claims, events] = await Promise.all([
		getSupabase()
			.from('expense_claims')
			.select('*')
			.eq('member_id', ownMemberId)
			.order('submitted_at', { ascending: false })
			.throwOnError(),
		client.query(moneyEventsQuery()),
	]);
	const thisYear = new Date().getFullYear();
	// What is open or approved, so still to be paid to them, and what was paid out this calendar year, in cents.
	let toReceiveCents = 0;
	let paidThisYearCents = 0;

	for (const claim of claims.data) {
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
		items: claims.data.map((claim) => ({
			id: claim.id,
			description: claim.description,
			// The event it was for, or "Algemeen".
			eventName: claim.event_id === null ? 'Algemeen' : events.get(claim.event_id)?.name ?? 'Algemeen',
			status: CLAIM_STATUSES[claim.status],
		})),
		// The claims as stored, which "Start" narrows to what was paid out lately and what is on its way.
		claims: claims.data,
	};
};

// The member's claims, newest first, for the list on "Jij › Declaraties": what they still get, what was paid out this
// year, and each claim with the event it was for and where it stands. "Start" narrows the same list with `select`.
export const ownClaimsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['me', 'claims'],
	queryFn: ({ client }) => loadOwnClaims(client, ownMemberId),
});

const loadOwnClaim = async (claimId: number, ownMemberId: number) => {
	const supabase = getSupabase();
	const [claimResult, treasurerResult] = await Promise.all([
		supabase.from('expense_claims').select('*, events (name)').eq('id', claimId).eq('member_id', ownMemberId).maybeSingle().throwOnError(),
		supabase.rpc('treasurer_name').throwOnError(),
	]);

	if (!claimResult.data) {
		return null;
	}

	const { events, ...claim } = claimResult.data;

	return {
		claim,
		// A claim for no event, or for one the member may not read, is for "Algemeen".
		eventName: events?.name ?? 'Algemeen',
		// Who decided on it and who paid it, for "Afgekeurd door Eva".
		people: await loadMoneyPeople([claim.decided_by, claim.paid_by]),
		// The treasurer's first name, for "Eva kijkt ernaar".
		treasurerName: treasurerResult.data ?? undefined,
	};
};

// One of the member's claims, with the event it was for, who decided on it and paid it, and the treasurer's name;
// null when it is not one of theirs, for a claim's own page.
export const ownClaimQuery = (claimId: number, ownMemberId: number) => queryOptions({
	queryKey: ['me', 'claims', claimId],
	queryFn: () => loadOwnClaim(claimId, ownMemberId),
});

const loadClaimForm = async (client: QueryClient, againId: number | undefined, ownMemberId: number) => {
	const supabase = getSupabase();
	const [treasurerResult, events] = await Promise.all([
		supabase.rpc('treasurer_name').throwOnError(),
		client.query(moneyEventsQuery()),
	]);
	// An empty form, dated today.
	const emptyDraft: ClaimDraft = {
		euros: null,
		eventId: GENERAL,
		description: '',
		receiptDate: getDutchDay(new Date()),
		iban: '',
		accountHolder: '',
	};
	const form = {
		events: [...events.values()],
		treasurerName: treasurerResult.data ?? undefined,
		draft: emptyDraft,
	};

	if (againId === undefined) {
		return form;
	}

	const { data: claim } = await supabase
		.from('expense_claims')
		.select('*')
		.eq('id', againId)
		.eq('member_id', ownMemberId)
		.maybeSingle()
		.throwOnError();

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

// What the form on "Jij › Declaraties › Nieuw" starts from: the events to pick from, the treasurer's name, and the form
// itself, empty or, for "opnieuw indienen", filled in from the member's rejected claim.
export const claimFormQuery = (againId: number | undefined, ownMemberId: number) => queryOptions({
	queryKey: ['me', 'claim-form', againId],
	queryFn: ({ client }) => loadClaimForm(client, againId, ownMemberId),
});

// Sends a new claim: the receipt goes up into the member's own folder of the receipts bucket (the only one its policy
// lets them write), then the claim is added. When the claim is not added, the receipt goes again: no claim points at it,
// and it can show an address or a bank card. It returns the new claim's id; a toast says whether the photo or the claim
// did not go.
export const useSubmitClaim = () => useSave({
	save: async (claim: NewClaim) => {
		const path = await uploadReceipt(`${claim.memberId}/`, claim.receipt);

		try {
			const { data } = await getSupabase()
				.from('expense_claims')
				.insert({
					event_id: claim.eventId,
					description: claim.description,
					amount_cents: claim.amountCents,
					receipt_date: claim.receiptDate,
					receipt_path: path,
					iban: claim.iban,
					account_holder: claim.accountHolder,
				})
				.select('id')
				.single()
				.throwOnError();

			return data.id;
		} catch (error) {
			await removeReceipt(path);
			throw error;
		}
	},
	// A StorageApiError comes from the upload, so the photo did not go up.
	failure: (error) => (error instanceof StorageApiError
		? 'De foto is niet geüpload. Probeer het opnieuw.'
		: 'Niet ingediend. Probeer het opnieuw.'),
	refresh: [['me', 'claims']],
});
