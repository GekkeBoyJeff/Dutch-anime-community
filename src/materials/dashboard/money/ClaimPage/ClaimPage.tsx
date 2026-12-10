'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { claimQuery, useApproveClaim, usePayClaims, useRejectClaim } from '@/data/money/claims';
import type { ClaimRejection, MoneyClaim } from '@/data/money/claims';
import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/members/getFirstName';
import { buildClaimSteps } from '@/lib/money/buildClaimSteps';
import { CLAIM_STATUSES } from '@/lib/money/claimStatuses';
import { maskIban } from '@/lib/money/maskIban';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import ReceiptCard from '@/materials/dashboard/money/ReceiptCard/ReceiptCard';
import RejectDialog from '@/materials/dashboard/money/RejectDialog/RejectDialog';
import Timeline from '@/materials/dashboard/Timeline/Timeline';

import '@/materials/dashboard/money/money.scss';
import './ClaimPage.scss';

// "Geld › Declaraties" › one claim, at /dashboard/geld/declaraties/declaratie/?id=…: its receipt, its details and its
// steps, with "Afkeuren", "Goedkeuren" or "Op betaald zetten" depending on where it stands. Without an account number
// it says to agree on cash.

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

// The site is a static export, so there is one built page for every claim: the claim comes from ?id= and is read in
// the browser.
const ClaimPage = () => {
	const searchParams = useSearchParams();
	const claimId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const loadedClaim = useQuery(claimQuery(claimId));
	const approveClaim = useApproveClaim();
	const payClaims = usePayClaims();
	const rejectClaim = useRejectClaim();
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

	const handleReject = (rejection: ClaimRejection) => rejectClaim.mutate(rejection, {
		onSuccess: () => setIsRejecting(false),
	});

	// The buttons for where the claim stands: open is approved or rejected, approved is paid or still rejected.
	const actions: HeaderAction[] = [];

	if (claim && !isOwn && (claim.status === 'open' || claim.status === 'approved')) {
		actions.push({
			value: 'Afkeuren',
			variant: 'outline',
			icon: 'close',
			onClick: () => setIsRejecting(true),
		});
	}

	if (claim?.status === 'open' && !isOwn) {
		actions.push({
			value: 'Goedkeuren',
			icon: 'check',
			disabled: approveClaim.isPending,
			onClick: handleApprove,
		});
	}

	if (claim?.status === 'approved') {
		actions.push({
			value: 'Op betaald zetten',
			icon: 'check',
			iconPosition: 'end',
			disabled: payClaims.isPending,
			onClick: handlePay,
		});
	}

	return (
		<div className="claim">
			<DashboardPage
				{...getClaimHeader(claim)}
				actions={actions}
				query={loadedClaim}
				failedText="Deze declaratie is niet geladen."
				missing={{
					title: 'Deze declaratie bestaat niet',
					text: 'Of je mag hem niet zien.',
					action: {
						value: 'Naar Declaraties',
						url: '/dashboard/geld/declaraties/',
					},
					size: 'page',
				}}
			>
				{(claimData) => (
					<>
						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
							>
								<ReceiptCard path={claimData.claim.receipt_path} />
							</Column>
							<Column
								span={{
									default: 12,
									desktop: 7,
								}}
							>
								<div className="claim-stack">
									<Card
										variant="outline"
										title="Gegevens"
									>
										<dl className="money-facts">
											<div className="money-facts-row">
												<dt className="money-facts-label">Wie</dt>
												<dd className="money-facts-value">{claimant}</dd>
											</div>
											<div className="money-facts-row">
												<dt className="money-facts-label">Waarvoor</dt>
												<dd className="money-facts-value">{claimData.claim.eventName}</dd>
											</div>
											<div className="money-facts-row">
												<dt className="money-facts-label">Datum op de bon</dt>
												<dd className="money-facts-value">{formatDate(claimData.claim.receipt_date, 'day')}</dd>
											</div>
											<div className="money-facts-row">
												<dt className="money-facts-label">Rekening</dt>
												<dd className="money-facts-value">{claimData.claim.iban ? maskIban(claimData.claim.iban) : 'Niet opgegeven'}</dd>
											</div>
										</dl>
										{!claimData.claim.iban && claimData.claim.status !== 'paid' && (
											<Hint
												icon="info"
												text={`${getFirstName(claimant)} gaf geen rekeningnummer. Spreek af hoe je betaalt, bijvoorbeeld contant op de stand.`}
											/>
										)}
										{isOwn && claimData.claim.status === 'open' && (
											<Hint
												icon="lock"
												text="Dit is je eigen declaratie. Iemand anders van Geld keurt hem goed of af."
											/>
										)}
									</Card>
									<Card
										variant="outline"
										title="Stappen"
									>
										<Timeline
											items={buildClaimSteps(claimData.claim, claimData.people, {
												kind: 'money',
												memberId: own.id,
											})}
										/>
									</Card>
								</div>
							</Column>
						</Columns>

						{isRejecting && (
							<RejectDialog
								claim={claimData.claim}
								isPending={rejectClaim.isPending}
								onClose={() => setIsRejecting(false)}
								onConfirm={handleReject}
							/>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default ClaimPage;
