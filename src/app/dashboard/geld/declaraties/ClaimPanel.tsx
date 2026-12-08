'use client';

// 'use client' makes this component also run in the browser: its buttons call the page's handlers there.

import { CLAIM_STATUSES, EUROS, buildClaimSteps, maskIban } from '@/lib/loadMoney';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Hint from '@/materials/dashboard/Hint/Hint';
import Timeline from '@/materials/dashboard/Timeline/Timeline';

import Receipt from '../Receipt';

// The side panel of "Geld › Declaraties › Open": one claim with its receipt, what it was for, the account, its steps,
// and "Afkeuren" or "Goedkeuren", so the treasurer checks it without leaving the list.

type ClaimPanelProps = {
	// The open claim to check.
	claim: ClaimRow;
	// The people the claim points at: who claimed it.
	people: Map<number, MoneyPerson>;
	// What it was for ("Dutch Comic Con winter", "Algemeen").
	eventName: string;
	// The members row of whoever looks, to stop them deciding on their own claim.
	viewerMemberId: number;
	// Called when "Goedkeuren" is pressed.
	onApprove: () => void;
	// Called when "Afkeuren" is pressed.
	onReject: () => void;
};

const ClaimPanel = ({
	claim,
	people,
	eventName,
	viewerMemberId,
	onApprove,
	onReject,
}: ClaimPanelProps) => {
	const claimant = people.get(claim.member_id)?.name ?? 'Verwijderd lid';
	// Nobody decides on their own claim; the database refuses it too.
	const isOwn = claim.member_id === viewerMemberId;

	return (
		<Card
			variant="outline"
			className="money-claim-panel"
		>
			<div className="money-claim-panel-head">
				<div>
					<Title
						value={EUROS.format(claim.amount_cents / 100)}
						size={3}
						element="p"
					/>
					<p className="body is-small">{`${claim.description} · ${claimant}`}</p>
				</div>
				<Tag
					value={CLAIM_STATUSES[claim.status].label}
					tone={CLAIM_STATUSES[claim.status].tone}
					isPill
				/>
			</div>
			<Receipt path={claim.receipt_path} />
			<dl className="money-facts">
				<div className="money-facts-row">
					<dt className="money-facts-label">Waarvoor</dt>
					<dd className="money-facts-value">{eventName}</dd>
				</div>
				<div className="money-facts-row">
					<dt className="money-facts-label">Rekening</dt>
					<dd className="money-facts-value">{claim.iban ? maskIban(claim.iban) : 'Niet opgegeven'}</dd>
				</div>
			</dl>
			<Timeline
				items={buildClaimSteps(claim, people, {
					kind: 'money',
					memberId: viewerMemberId,
				})}
			/>
			{isOwn && (
				<Hint
					icon="lock"
					text="Dit is je eigen declaratie. Iemand anders van Geld keurt hem goed of af."
				/>
			)}
			{!isOwn && (
				<div className="money-claim-panel-buttons">
					<Button
						variant="outline"
						value="Afkeuren"
						onClick={onReject}
					/>
					<Button
						value="Goedkeuren"
						onClick={onApprove}
					/>
				</div>
			)}
		</Card>
	);
};

export default ClaimPanel;
