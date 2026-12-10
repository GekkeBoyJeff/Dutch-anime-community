// The side panel of "Geld › Declaraties › Open": one claim with its receipt, what it was for, the account, its steps,
// and "Afkeuren" or "Goedkeuren", so the treasurer checks it without leaving the list.

import type { MoneyClaim } from '@/data/money/claims';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import { formatEuros } from '@/lib/formatEuros';
import { buildClaimSteps } from '@/lib/money/buildClaimSteps';
import { CLAIM_STATUSES } from '@/lib/money/claimStatuses';
import { maskIban } from '@/lib/money/maskIban';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Hint from '@/materials/dashboard/Hint/Hint';
import Receipt from '@/materials/dashboard/money/Receipt/Receipt';
import Timeline from '@/materials/dashboard/Timeline/Timeline';


type ClaimPanelProps = {
	claim: MoneyClaim;
	// The people the claim points at, for its steps.
	people: Map<number, MoneyPerson>;
	// The members row of whoever looks, to stop them deciding on their own claim.
	viewerMemberId: number;
	isPending: boolean;
	onApprove: () => void;
	onReject: () => void;
};

const ClaimPanel = ({
	claim,
	people,
	viewerMemberId,
	isPending,
	onApprove,
	onReject,
}: ClaimPanelProps) => {
	// Nobody decides on their own claim; the database refuses it too.
	const isOwn = claim.member_id === viewerMemberId;

	return (
		<Card
			variant="outline"
			className="claim-panel"
		>
			<div className="claim-panel-head">
				<div>
					<Title
						value={formatEuros(claim.amount_cents)}
						size={3}
						element="p"
					/>
					<p className="body is-small">{`${claim.description} · ${claim.claimantName}`}</p>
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
					<dd className="money-facts-value">{claim.eventName}</dd>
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
				<div className="claim-panel-actions">
					<Button
						variant="outline"
						value="Afkeuren"
						onClick={onReject}
					/>
					<Button
						value="Goedkeuren"
						disabled={isPending}
						onClick={onApprove}
					/>
				</div>
			)}
		</Card>
	);
};

export default ClaimPanel;
