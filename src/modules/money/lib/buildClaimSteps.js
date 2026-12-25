// What: the steps of one claim as a timeline: submitted, approved or rejected, paid, with who did each and when.
// Why: the claim in Geld and the own claim in Jij show the same timeline.
// Use: buildClaimSteps(claim, people, viewer).map(({ key, ...step }) => <TimelineItem key={key} {...step} />)

import { formatDate, formatWhen } from '@/lib/formatDates';
import { getFirstName } from '@/lib/getFirstName';
import type { KeyedTimelineItem } from '@/materials/components/TimelineItem/TimelineItem';
import type { ClaimRow } from '@/modules/money/data/claims';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';

// Who looks at a claim's steps: Geld (the treasurer and the others who decide), or the member whose claim it is.
type ClaimViewer =
	| { kind: 'money'; memberId: number }
	| { kind: 'own'; treasurerName?: string };

// The steps of a claim, from "Ingediend" to "Betaald", as Geld or the claimant sees them. A claim waits for Geld after
// it is submitted, is approved or rejected, and is paid in the bank app or in cash.
export const buildClaimSteps = (claim: ClaimRow, people: Map<number, MoneyPerson>, viewer: ClaimViewer): KeyedTimelineItem[] => {
	const claimant = claim.member_id === null ? 'Verwijderd lid' : getFirstName(people.get(claim.member_id)?.name ?? 'Lid');
	const decider = claim.decided_by === null ? 'Geld' : getFirstName(people.get(claim.decided_by)?.name ?? 'Geld');
	const steps: KeyedTimelineItem[] = [
		{
			key: 'submitted',
			title: 'Ingediend',
			sub: viewer.kind === 'money' ? `${formatWhen(claim.submitted_at, 'dayTime')} · ${claimant}` : formatWhen(claim.submitted_at, 'dayTime'),
			tone: 'green',
			icon: 'check',
		},
	];

	if (claim.status === 'open') {
		let waitingTitle = 'Wacht op jou';

		if (viewer.kind === 'own') {
			waitingTitle = `${viewer.treasurerName ?? 'De penningmeester'} kijkt ernaar`;
		} else if (viewer.memberId === claim.member_id) {
			// Nobody decides on their own claim: for the treasurer's own, someone else with Geld does.
			waitingTitle = 'Wacht op een ander van Geld';
		}

		steps.push({
			key: 'waiting',
			title: waitingTitle,
			sub: viewer.kind === 'own' ? 'Meestal binnen 3 dagen' : undefined,
			tone: 'yellow',
			icon: 'clock',
		});
	}

	if (claim.status === 'rejected') {
		steps.push({
			key: 'rejected',
			title: `Afgekeurd door ${decider}`,
			sub: `“${claim.rejection_message ?? claim.rejection_reason}”`,
			tone: 'red',
			icon: 'close',
		});
		return steps;
	}

	if (claim.status === 'approved' || claim.status === 'paid') {
		const decidedAt = claim.decided_at ?? claim.submitted_at;

		steps.push({
			key: 'approved',
			title: viewer.kind === 'own' ? `Goedgekeurd door ${decider}` : 'Goedgekeurd',
			sub: viewer.kind === 'own' ? formatDate(decidedAt, 'shortDay') : `${formatWhen(decidedAt, 'dayTime')} · ${decider}`,
			tone: 'green',
			icon: 'check',
		});
	}

	if (claim.status === 'paid' && claim.paid_at) {
		steps.push({
			key: 'paid',
			title: 'Betaald',
			sub: `${formatDate(claim.paid_at, 'shortDay')} · ${claim.paid_in_cash ? 'contant' : 'op je rekening'}`,
			tone: 'green',
			icon: 'euro',
		});
		return steps;
	}

	steps.push({
		key: 'to-pay',
		title: 'Betalen',
		sub: viewer.kind === 'money' && claim.status === 'approved' ? `Daarna krijgt ${claimant} een melding` : undefined,
		icon: 'euro',
	});

	return steps;
};
