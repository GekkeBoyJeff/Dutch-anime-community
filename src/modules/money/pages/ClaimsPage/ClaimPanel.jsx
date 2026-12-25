import { animateListRows } from '@/lib/animateListRows';
import { formatEuros } from '@/lib/formatEuros';
import FactList from '@/materials/components/FactList/FactList';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import Hint from '@/materials/dashboard/Hint/Hint';
import SidePanel from '@/materials/dashboard/SidePanel/SidePanel';
import ClaimReceipt from '@/modules/money/components/ClaimReceipt/ClaimReceipt';
import { buildClaimSteps } from '@/modules/money/lib/buildClaimSteps';
import { CLAIM_STATUSES, formatClaimAccount, OWN_CLAIM_HINT } from '@/modules/money/lib/describeClaim';

/**
 * ClaimPanel is the side panel of "Geld › Declaraties › Open": one claim with its receipt, what it was for, the
 * account, its steps, and "Afkeuren" or "Goedkeuren", so the treasurer checks it without leaving the list. Nobody
 * decides on their own claim: on it a line says someone else of "Geld" decides.
 */
const ClaimPanel = ({
	// The open claim chosen in the list.
	claim,
	// The people the claim points at, for its steps.
	people,
	// The members row of whoever looks, to stop them deciding on their own claim.
	viewerMemberId,
	// Shows a spinner on "Goedkeuren" while the claim is approved.
	isPending,
	// Approves the claim ("Goedkeuren").
	onApprove,
	// Opens "Declaratie afkeuren".
	onReject,
	// Shows it as a sheet over the list, where there is no room beside it. Defaults to false.
	isSheet = false,
	// Called when the sheet closes.
	onClose,
}) => {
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
						value: formatClaimAccount(claim.iban),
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
					text={OWN_CLAIM_HINT}
				/>
			)}
		</SidePanel>
	);
};

export default ClaimPanel;
