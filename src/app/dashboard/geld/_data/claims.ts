// The expense claims as "Geld › Declaraties" works with them: the lists, one claim, a receipt, and approving, paying
// and rejecting. Only Geld reads every claim (RLS) and the database functions decide who may approve, pay or reject
// (never your own claim); the people come through money_people(), because only Leden may read the members table.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import type { ClaimRow } from '@/data/money/claims';
import { loadMoneyPeople } from '@/data/money/moneyPeople';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { getFirstName } from '@/lib/members/getFirstName';


// A claim as Geld shows it: the row, with what it was for ("Dutch Comic Con winter", "Algemeen") and who claimed it.
export type MoneyClaim = ClaimRow & {
	eventName: string;
	claimantName: string;
};

// Which claim to approve, and what the toast says once it is: the list names the claim, its own page does not.
type ClaimApproval = {
	claimId: number;
	successTitle: string;
};

// Which claims were paid, and what the toast says once they are marked: the list says where the amounts went, a
// claim's own page who gets a notification.
type ClaimsPayment = {
	claimIds: number[];
	successTitle: string;
};

// A claim to reject: which one, who claimed it (for the toast), why, and the word to the member.
export type ClaimRejection = {
	claimId: number;
	claimantName: string;
	reason: string;
	// What the member reads beside the reason, when there is one.
	message?: string;
};

// How long a link to a receipt works, in seconds.
const LINK_LIFETIME = 60 * 60;

// A claim with the name of its event.
const selectClaims = () => getSupabase().from('expense_claims').select('*, events (name)');

type ClaimWithEvent = QueryData<ReturnType<typeof selectClaims>>[number];

// A claim for no event, or for one the viewer may not read, is for "Algemeen"; a claim whose member is gone is of
// "Verwijderd lid".
const toMoneyClaim = ({ events, ...claim }: ClaimWithEvent, people: Map<number, MoneyPerson>): MoneyClaim => ({
	...claim,
	eventName: events?.name ?? 'Algemeen',
	claimantName: people.get(claim.member_id)?.name ?? 'Verwijderd lid',
});

const loadClaims = async () => {
	const { data } = await selectClaims()
		.in('status', ['open', 'approved', 'paid'])
		.order('submitted_at', { ascending: false })
		.throwOnError();
	const people = await loadMoneyPeople(data.flatMap((claim) => [claim.member_id, claim.decided_by]));

	return {
		claims: data.map((claim) => toMoneyClaim(claim, people)),
		// Who claimed and who decided.
		people,
	};
};

// The claims Geld works with, newest first, for the three lists of "Geld › Declaraties": open, approved and paid; a
// rejected one is done and only its member follows it.
export const claimsQuery = () => queryOptions({
	queryKey: ['money', 'claims'],
	queryFn: loadClaims,
});

const loadClaim = async (claimId: number) => {
	const { data } = await selectClaims().eq('id', claimId).maybeSingle().throwOnError();

	if (!data) {
		return null;
	}

	const people = await loadMoneyPeople([data.member_id, data.decided_by, data.paid_by]);

	return {
		claim: toMoneyClaim(data, people),
		// Who claimed, decided and paid it, for its steps.
		people,
	};
};

// One claim with the event it was for and who claimed, decided and paid it, for its own page; null when there is no
// such claim, or when the viewer may not see it.
export const claimQuery = (claimId: number) => queryOptions({
	queryKey: ['money', 'claims', claimId],
	queryFn: () => loadClaim(claimId),
});

// A link to a receipt in the private bucket receipts, valid for an hour; it throws when there is none, also when the
// file is not there. The bucket's policies give one to the member who uploaded it, and to Geld. The pdf of the claims
// to pay awaits it per claim.
export const loadReceiptUrl = async (path: string): Promise<string> => {
	const { data } = await getSupabase().storage.from('receipts').throwOnError().createSignedUrl(path, LINK_LIFETIME);

	// data is typed as possibly null even with throwOnError(); without a link it threw above.
	return data?.signedUrl ?? '';
};

// The link for the side panel of the list and a claim's own page. It sits outside 'money': approving, paying or
// rejecting a claim does not change its receipt, so a save in Geld leaves the picture on screen alone. It counts as
// fresh for 50 minutes, less than the hour it works, so a link shown again later is loaded anew before it runs out.
export const receiptUrlQuery = (path: string) => queryOptions({
	queryKey: ['receipts', path],
	queryFn: () => loadReceiptUrl(path),
	staleTime: 50 * 60 * 1000,
});

// Approves an open claim through approve_expense_claim(): "Goedkeuren" in the side panel and on a claim's own page.
// The approved claim then waits to be paid.
export const useApproveClaim = () => useSave({
	save: (approval: ClaimApproval) => getSupabase().rpc('approve_expense_claim', { target_claim: approval.claimId }).throwOnError(),
	success: (approval) => approval.successTitle,
	failure: 'Niet goedgekeurd. Probeer het opnieuw.',
	refresh: [['money']],
});

// Marks approved claims paid through mark_expense_claims_paid(): "Op betaald zetten" for the ticked claims and for one
// claim on its own page. The site never moves money: the treasurer pays in the bank app or in cash first. The database
// turns each paid claim into a cost and sends its member a notification.
export const usePayClaims = () => useSave({
	save: (payment: ClaimsPayment) => getSupabase().rpc('mark_expense_claims_paid', { target_claims: payment.claimIds }).throwOnError(),
	success: (payment) => payment.successTitle,
	failure: 'Niet op betaald gezet. Probeer het opnieuw.',
	refresh: [['money']],
});

// Rejects a claim through reject_expense_claim(), with the reason and a word to the member: "Declaratie afkeuren" from
// the side panel and a claim's own page. The database sends the member both as a push.
export const useRejectClaim = () => useSave({
	save: (rejection: ClaimRejection) => getSupabase().rpc('reject_expense_claim', {
		target_claim: rejection.claimId,
		reason: rejection.reason,
		message: rejection.message,
	}).throwOnError(),
	success: (rejection) => `Afgekeurd. ${getFirstName(rejection.claimantName)} krijgt een melding met de reden.`,
	failure: 'Niet afgekeurd. Probeer het opnieuw.',
	refresh: [['money']],
});
