'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { animateListRows } from '@/lib/animateListRows';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/getFirstName';
import { CLAIMS_URL } from '@/lib/urls/buildMoneyUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import ClaimReceipt from '@/modules/money/components/ClaimReceipt/ClaimReceipt';
import RejectClaimDialog from '@/modules/money/components/RejectClaimDialog/RejectClaimDialog';
import type { MoneyClaim } from '@/modules/money/data/claims';
import { claimQuery, receiptUrlQuery, useApproveClaim, usePayClaims } from '@/modules/money/data/claims';
import { buildClaimSteps } from '@/modules/money/lib/buildClaimSteps';
import { CLAIM_STATUSES, formatClaimAccount, OWN_CLAIM_HINT } from '@/modules/money/lib/describeClaim';

// The header: "Declaratie" until the claim has loaded, or when it does not exist; then its amount, what it was for and
// who claimed it, and its step.
const getClaimHeader = (claim: MoneyClaim | undefined): DashboardPageHeader => {
	if (!claim) {
		return { title: 'Declaratie' };
	}

	return {
		title: formatEuros(claim.amount_cents),
		crumb: claim.description,
		facts: [{ text: `${claim.description} · ${claim.claimantName}` }],
		tag: {
			value: CLAIM_STATUSES[claim.status].label,
			tone: CLAIM_STATUSES[claim.status].tone,
		},
	};
};

// Whoever looks, and what the header's buttons do.
type ClaimActionContext = {
	// Whether the claim is the viewer's own: nobody decides on their own claim.
	isOwn: boolean;
	// Shows a spinner on "Goedkeuren" while the claim is approved.
	isApproving: boolean;
	// Shows a spinner on "Op betaald zetten" while the claim is paid.
	isPaying: boolean;
	// Opens "Declaratie afkeuren".
	onReject: () => void;
	// Approves the claim ("Goedkeuren").
	onApprove: () => void;
	// Marks the claim as paid ("Op betaald zetten").
	onPay: () => void;
};

// The header's buttons for where the claim stands: an open claim is approved or rejected, an approved one is paid or
// still rejected. Paying an approved claim of your own is fine, because someone else approved it.
const getClaimActions = (claim: MoneyClaim | undefined, context: ClaimActionContext): HeaderAction[] => {
	const actions: HeaderAction[] = [];

	if (claim && !context.isOwn && (claim.status === 'open' || claim.status === 'approved')) {
		actions.push({
			value: 'Afkeuren',
			variant: 'outline',
			icon: 'close',
			onClick: context.onReject,
		});
	}

	if (claim?.status === 'open' && !context.isOwn) {
		actions.push({
			value: 'Goedkeuren',
			icon: 'check',
			isPending: context.isApproving,
			onClick: context.onApprove,
		});
	}

	if (claim?.status === 'approved') {
		actions.push({
			value: 'Op betaald zetten',
			icon: 'check',
			isPending: context.isPaying,
			onClick: context.onPay,
		});
	}

	return actions;
};

type ClaimDetailsCardProps = {
	// The claim, with who claimed it and the event it is for.
	claim: MoneyClaim;
	// Whether it is the viewer's own claim: then an open one says that someone else decides on it.
	isOwn: boolean;
};

// The card "Gegevens": who claimed it, what for and the date on the receipt; while it is still to be paid also the
// account, with a line when there is no account number; and a line when it is the viewer's own claim.
const ClaimDetailsCard = ({
	claim,
	isOwn,
}: ClaimDetailsCardProps) => {
	// A paid or rejected claim loses its account number in the nightly clean-up, so it shows no account at all:
	// "Niet opgegeven" would be untrue for a claim that had one.
	const isStillToPay = claim.status === 'open' || claim.status === 'approved';

	return (
		<Card
			variant="outline"
			title="Gegevens"
		>
			<FactList
				variant="end-value"
				items={[
					{
						label: 'Wie',
						value: claim.claimantName,
					},
					{
						label: 'Waarvoor',
						value: claim.eventName,
					},
					{
						label: 'Datum op de bon',
						value: formatDate(claim.receipt_date, 'day'),
					},
					...(isStillToPay ? [{ label: 'Rekening', value: formatClaimAccount(claim.iban) }] : []),
				]}
			/>
			{isStillToPay && !claim.iban && (
				<Hint
					icon="info"
					text={`${getFirstName(claim.claimantName)} gaf geen rekeningnummer. Spreek af hoe je betaalt, bijvoorbeeld contant op de stand.`}
				/>
			)}
			{isOwn && claim.status === 'open' && (
				<Hint
					icon="lock"
					text={OWN_CLAIM_HINT}
				/>
			)}
		</Card>
	);
};

type ClaimReceiptCardProps = {
	// The receipt's path in the private bucket receipts; null once it was removed, two years after its money year.
	path: string | null;
};

// The card "Bon": the receipt, with "Openen" to see it full size in a new tab once its link has loaded. The receipt
// loads the same link (one query) and says so itself when it fails.
const ClaimReceiptCard = ({ path }: ClaimReceiptCardProps) => {
	const receipt = useQuery(receiptUrlQuery(path));

	return (
		<Card
			variant="outline"
			title="Bon"
			action={receipt.data
				? {
					value: 'Openen',
					url: receipt.data,
					target: '_blank',
				}
				: undefined}
		>
			<ClaimReceipt path={path} />
		</Card>
	);
};

/**
 * ClaimPage is "Geld › Declaraties" › one claim, at /dashboard/geld/declaraties/declaratie/?id=…: its receipt, its
 * details and its steps, with "Afkeuren", "Goedkeuren" or "Op betaald zetten" depending on where it stands. Without an
 * account number it says to agree on cash.
 *
 * The site is a static export, so there is one built page for every claim: the claim comes from ?id= and is read in
 * the browser.
 */
const ClaimPage = () => {
	const searchParams = useSearchParams();
	const claimId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const loadedClaim = useQuery(claimQuery(claimId));
	const approveClaim = useApproveClaim();
	const payClaims = usePayClaims();
	const [isRejecting, setIsRejecting] = useState(false);
	const loaded = loadedClaim.data ?? undefined;
	const claim = loaded?.claim;
	const claimant = claim?.claimantName ?? '';
	// Nobody decides on their own claim; the database refuses it too. Paying it after someone else approved it is fine.
	const isOwn = claim?.member_id === own.id;

	const handleApprove = () => approveClaim.mutate({
		claimId,
		successTitle: 'Goedgekeurd. Hij staat nu onder Te betalen.',
	});

	const handlePay = () => payClaims.mutate({
		claimIds: [claimId],
		successTitle: `Op betaald gezet. ${getFirstName(claimant)} krijgt een melding.`,
	});

	return (
		<div className="claim">
			<DashboardPage
				{...getClaimHeader(claim)}
				actions={getClaimActions(claim, {
					isOwn,
					isApproving: approveClaim.isPending,
					isPaying: payClaims.isPending,
					onReject: () => setIsRejecting(true),
					onApprove: handleApprove,
					onPay: handlePay,
				})}
				query={loadedClaim}
				failedText="Deze declaratie is niet geladen."
				missing={{
					title: 'Deze declaratie bestaat niet',
					text: 'Of je mag hem niet zien.',
					action: {
						value: 'Naar Declaraties',
						url: CLAIMS_URL,
					},
					size: 'page',
				}}
			>
				{(claimData) => (
					<>
						<Columns>
							<Column span={{ desktop: 5 }}>
								<ClaimReceiptCard path={claimData.claim.receipt_path} />
							</Column>
							<Column span={{ desktop: 7 }}>
								<div className="claim-stack">
									<ClaimDetailsCard
										claim={claimData.claim}
										isOwn={isOwn}
									/>
									<Card
										variant="outline"
										title="Stappen"
									>
										<ol ref={animateListRows}>
											{buildClaimSteps(claimData.claim, claimData.people, {
												kind: 'money',
												memberId: own.id,
											}).map(({ key, ...step }) => (
												<TimelineItem
													key={key}
													{...step}
												/>
											))}
										</ol>
									</Card>
								</div>
							</Column>
						</Columns>

						{isRejecting && (
							<RejectClaimDialog
								claim={claimData.claim}
								onClose={() => setIsRejecting(false)}
							/>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default ClaimPage;
