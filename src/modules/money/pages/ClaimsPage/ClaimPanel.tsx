import { animateListRows } from '@/lib/animateListRows';
import { formatEuros } from '@/lib/formatEuros';
import FactList from '@/materials/components/FactList/FactList';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import Hint from '@/materials/dashboard/Hint/Hint';
import SidePanel from '@/materials/dashboard/SidePanel/SidePanel';
import ClaimReceipt from '@/modules/money/components/ClaimReceipt/ClaimReceipt';
import type { MoneyClaim } from '@/modules/money/data/claims';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import { buildClaimSteps } from '@/modules/money/lib/buildClaimSteps';
import { CLAIM_STATUSES } from '@/modules/money/lib/claimStatuses';
import { maskIban } from '@/modules/money/lib/maskIban';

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
	// Shows it as a sheet over the list, where there is no room beside it. Defaults to false.
	isSheet?: boolean;
	// Called when the sheet closes.
	onClose: () => void;
};

/**
 * ClaimPanel is the side panel of "Geld › Declaraties › Open": one claim with its receipt, what it was for, the
 * account, its steps, and "Afkeuren" or "Goedkeuren", so the treasurer checks it without leaving the list. Nobody
 * decides on their own claim: on it a line says someone else of "Geld" decides.
 */
const ClaimPanel = ({
	claim,
	people,
	viewerMemberId,
	isPending,
	onApprove,
	onReject,
	isSheet = false,
	onClose,
}: ClaimPanelProps) => {
	// Nobody decides on their own claim; the database refuses it too.
	const isOwn = claim.member_id === viewerMemberId;

	return (
		<SidePanel
			title={formatEuros(claim.amount_cents)}
			text={`${claim.description} · ${claim.claimantName}`}
			tag={{
				value: CLAIM_STATUSES[claim.status].label,
				tone: CLAIM_STATUSES[claim.status].tone,
			}}
			confirmLabel={isOwn ? undefined : 'Goedkeuren'}
			isConfirmPending={isPending}
			onConfirm={onApprove}
			action={isOwn
				? undefined
				: {
					variant: 'outline',
					value: 'Afkeuren',
					onClick: onReject,
				}}
			isSheet={isSheet}
			onClose={onClose}
		>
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
		</SidePanel>
	);
};

export default ClaimPanel;
