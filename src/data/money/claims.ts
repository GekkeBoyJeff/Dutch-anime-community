// The claims of Geld: a claim as the database gives it, and as a row of a list. Only Geld (the hoofd yakuza, the
// oyabun and the treasurer) reads every claim; a member reads only their own, and the event team the claims of its
// event through event_claims() (RLS).

import type { MoneyEvent } from '@/data/money/moneyEvents';
import type { PeopleNames } from '@/data/money/moneyPeople';
import { getFirstName } from '@/lib/members/getFirstName';
import { buildClaimUrl } from '@/lib/money/buildClaimUrl';
import type { ClaimStatus } from '@/lib/money/claimStatuses';
import { CLAIM_STATUSES } from '@/lib/money/claimStatuses';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import type { Tables } from '@/types/database.types';

export type ClaimRow = Tables<'expense_claims'>;

// What the row of a claim in the list shows. A ClaimRow has it, and so does a claim the event team reads through
// event_claims(), which leaves out the account number.
export type ClaimSummary = {
	id: number;
	event_id: number | null;
	member_id: number;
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
	const claimant = people.get(claim.member_id);
	const parts: string[] = [];

	if (isEventShown) {
		parts.push(claim.event_id === null ? 'Algemeen' : events.get(claim.event_id)?.name ?? 'Algemeen');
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
