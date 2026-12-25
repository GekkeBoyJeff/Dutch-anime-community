// The expense claims: a claim as the database gives it and as a row of a list, and as "Geld › Declaraties" works with
// them: the lists, one claim, a receipt, and approving, paying and rejecting. Only Geld (the hoofd yakuza, the oyabun
// and the treasurer) reads every claim and a member only their own (RLS); the event team reads the claims of an event,
// without the account number, through event_claims(). The database functions decide who may approve or reject (never
// your own claim) and pay; the people come through money_people(), because only Leden may read the members table.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions, skipToken } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { getFirstName } from '@/lib/getFirstName';
import { buildClaimUrl } from '@/lib/urls/buildMoneyUrls';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import { loadMoneyPeople } from '@/modules/money/data/moneyPeople';
import type { MoneyPerson, PeopleNames } from '@/modules/money/data/moneyPeople';
import { CLAIM_STATUSES } from '@/modules/money/lib/describeClaim';
import { GENERAL_LABEL, getEventName } from '@/modules/money/lib/describeCost';
import type { Enums, Tables } from '@/types/database.types';
import type { CategoryColor } from '@/types/shapes';

// One cost, claim or income in the list.
export type MoneyListRow = {
	// Unique in the list, also between a cost and a claim with the same id: 'cost-12', 'claim-4', 'income-3'.
	key: string;
	// The day it was paid or came in; it also decides the month it stands under.
	date: Date;
	// What it was ("Busje huren") or who it came from ("Name Surname").
	title: string;
	// The line under it: the event and who paid ("Dutch Comic Con winter · DAC-rekening").
	sub: string;
	// A coloured word at the end of that line: a claim that was paid (good) or is still on its way (waiting), after a
	// comma; or a Ko-fi name still to link (action), after a dot.
	note?: {
		// The words themselves ("declaratie betaald", "Koppelen").
		text: string;
		// How it looks: green for good, yellow for waiting, heavier text for something to do.
		tone: 'good' | 'waiting' | 'action';
	};
	// The category, as a Category: its name and the colour of its square.
	category: {
		// The name ("Standhuur").
		value: string;
		// The colour of its square (see CategoryColor).
		color: CategoryColor;
	};
	// The amount in cents, so sums stay exact.
	amountCents: number;
	// A claim that is not paid yet: it shows in the list, but counts in no total, because a claim becomes a cost only
	// when it is paid. Defaults to false.
	isPending?: boolean;
	// The row's own page, such as a claim's, opened as a link.
	url?: string;
	// Opens the row to change it, such as a cost in a panel. Without it and without url the row is only read (no button,
	// no arrow), as for the event team, who cannot change a cost.
	onSelect?: () => void;
};

// A claim to reject: which one, who claimed it (for the toast), why, and the word to the member.
type ClaimRejection = {
	claimId: number;
	claimantName: string;
	reason: string;
	// What the member reads beside the reason, when there is one.
	message?: string;
};

// Where a claim stands, as the database keeps it (the enum expense_claim_status), with its word and colour in
// describeClaim.ts.
export type ClaimStatus = Enums<'expense_claim_status'>;

export type ClaimRow = Tables<'expense_claims'>;

// What the row of a claim in the list shows. A ClaimRow has it, and so does a claim the event team reads through
// event_claims(), which leaves out the account number.
export type ClaimSummary = {
	id: number;
	event_id: number | null;
	member_id: number | null;
	description: string;
	amount_cents: number;
	receipt_date: string;
	status: ClaimStatus;
};

// A claim that is open or approved but not paid yet, as a row of the list, so Geld sees what is still coming. The
// line under it says the event (on Kosten) and who claimed it, with where the claim stands: "Name, declaratie open".
// It counts in no total until it is paid; then it comes back as a cost.
export const toClaimRow = (
	claim: ClaimSummary,
	events: Map<number, MoneyEvent>,
	people: PeopleNames,
	isEventShown: boolean,
): MoneyListRow => {
	const claimant = claim.member_id === null ? undefined : people.get(claim.member_id);
	const parts: string[] = [];

	if (isEventShown) {
		parts.push(getEventName(claim.event_id, events));
	}

	if (claimant) {
		parts.push(getFirstName(claimant.name));
	}

	return {
		key: `claim-${claim.id}`,
		date: new Date(claim.receipt_date),
		title: claim.description,
		sub: parts.join(' · '),
		note: {
			text: `declaratie ${CLAIM_STATUSES[claim.status].label.toLowerCase()}`,
			tone: 'waiting',
		},
		// A claim has no category: the member does not choose one when claiming.
		category: {
			value: 'Declaratie',
			color: 'light-grey',
		},
		amountCents: claim.amount_cents,
		isPending: true,
		url: buildClaimUrl(claim.id),
	};
};

// A claim as Geld shows it: the row, with what it was for ("Dutch Comic Con winter", "Algemeen") and who claimed it.
export type MoneyClaim = ClaimRow & {
	eventName: string;
	// Who claimed it; none once the claim lost its member (two years after its money year) or Geld may not see them.
	claimant?: MoneyPerson;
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

// How long a link to a receipt works, in seconds.
const LINK_LIFETIME = 60 * 60;

// A claim with the name of its event.
const selectClaims = () => getSupabase().from('expense_claims').select('*, events (name)');

type ClaimWithEvent = QueryData<ReturnType<typeof selectClaims>>[number];

// A claim for no event, or for one the viewer may not read, is for "Algemeen"; a claim whose member is gone is of
// "Verwijderd lid".
const toMoneyClaim = ({ events, ...claim }: ClaimWithEvent, people: Map<number, MoneyPerson>): MoneyClaim => {
	const claimant = claim.member_id === null ? undefined : people.get(claim.member_id);

	return {
		...claim,
		eventName: events?.name ?? GENERAL_LABEL,
		claimant,
		claimantName: claimant?.name ?? 'Verwijderd lid',
	};
};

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

	const people = await loadMoneyPeople([data.member_id, data.decided_by]);

	return {
		claim: toMoneyClaim(data, people),
		// Who claimed and decided it, for its steps.
		people,
	};
};

// One claim with the event it was for and who claimed and decided it, for its own page; null when there is no such
// claim, or when the viewer may not see it.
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
// A receipt removed two years after its money year (path null) has no link: skipToken leaves the query unrun.
export const receiptUrlQuery = (path: string | null) => queryOptions({
	queryKey: ['receipts', path],
	queryFn: path === null ? skipToken : () => loadReceiptUrl(path),
	staleTime: 50 * MILLISECONDS_PER_MINUTE,
});

// Approves an open claim through approve_expense_claim(): "Goedkeuren" in the side panel and on a claim's own page.
// The approved claim then waits to be paid. Like paying and rejecting, it also refreshes the member's own claims
// (['me', 'claims']), which "Jij › Declaraties" and Start show: the claim may be the treasurer's own.
export const useApproveClaim = () => useSave({
	save: (approval: ClaimApproval) => getSupabase().rpc('approve_expense_claim', { target_claim: approval.claimId }).throwOnError(),
	success: (approval) => approval.successTitle,
	failure: 'Niet goedgekeurd. Probeer het opnieuw.',
	refresh: [['money'], ['me', 'claims']],
});

// Marks approved claims paid through mark_expense_claims_paid(): "Op betaald zetten" for the ticked claims and for one
// claim on its own page. The site never moves money: the treasurer pays in the bank app or in cash first. The database
// turns each paid claim into a cost and sends its member a notification.
export const usePayClaims = () => useSave({
	save: (payment: ClaimsPayment) => getSupabase().rpc('mark_expense_claims_paid', { target_claims: payment.claimIds }).throwOnError(),
	success: (payment) => payment.successTitle,
	failure: 'Niet op betaald gezet. Probeer het opnieuw.',
	refresh: [['money'], ['me', 'claims']],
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
	refresh: [['money'], ['me', 'claims']],
});
