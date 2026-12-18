// ClaimPanel is the side panel of "Geld › Declaraties › Open": one claim with its receipt, what it was for, the account,
// its steps, and "Afkeuren" or "Goedkeuren", so the treasurer checks it without leaving the list.

import type { MoneyClaim } from '@/data/money/claims';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import { animateListRows } from '@/lib/animateListRows';
import { formatEuros } from '@/lib/formatEuros';
import { buildClaimSteps } from '@/lib/money/buildClaimSteps';
import { CLAIM_STATUSES } from '@/lib/money/claimStatuses';
import { maskIban } from '@/lib/money/maskIban';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import Hint from '@/materials/dashboard/Hint/Hint';
import ClaimReceipt from '@/materials/dashboard/money/ClaimReceipt/ClaimReceipt';

export type ClaimPanelProps = {
	// The open claim chosen in the list.
	claim: MoneyClaim;
	// The people the claim points at, for its steps.
	people: Map<number, MoneyPerson>;
	// The members row of whoever looks, to stop them deciding on their own claim.
	viewerMemberId: number;
	// Shows a spinner on "Goedkeuren" while the claim is approved.
	isPending: boolean;
	// Approves the claim ("Goedkeuren").
	onApprove: () => void;
	// Opens "Declaratie afkeuren".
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
			variant="filled"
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
			<ClaimReceipt path={claim.receipt_path} />
			<FactList
				variant="end-value"
				items={[
					{
						label: 'Waarvoor',
						value: claim.eventName,
					},
					{
						label: 'Rekening',
						value: claim.iban ? maskIban(claim.iban) : 'Niet opgegeven',
					},
				]}
			/>
			<ol ref={animateListRows}>
				{buildClaimSteps(claim, people, {
					kind: 'money',
					memberId: viewerMemberId,
				}).map(({ key, ...step }) => (
					<TimelineItem
						key={key}
						{...step}
					/>
				))}
			</ol>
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
						isPending={isPending}
						onClick={onApprove}
					/>
				</div>
			)}
		</Card>
	);
};

export default ClaimPanel;
