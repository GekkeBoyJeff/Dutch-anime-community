'use client';

// 'use client' makes this page also run in the browser: it loads the claim there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import {
	CLAIM_STATUSES,
	EUROS,
	LONG_DAY,
	buildClaimSteps,
	getFirstName,
	maskIban,
} from '@/lib/loadMoney';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import Timeline from '@/materials/dashboard/Timeline/Timeline';

import { useApproveClaim } from '../_data/useApproveClaim';
import { usePayClaims } from '../_data/usePayClaims';
import { useRejectClaim } from '../_data/useRejectClaim';
import type { ClaimRejection } from '../_data/useRejectClaim';
import RejectDialog from '../_parts/RejectDialog';

import { claimQuery } from './_data/loadClaim';
import ReceiptCard from './_parts/ReceiptCard';

import '../../money.scss';
import './claim.scss';

// "Geld › Declaraties" › one claim, at /dashboard/geld/declaraties/declaratie/?id=…: its receipt, its details and its
// steps, with "Afkeuren", "Goedkeuren" or "Op betaald zetten" depending on where it stands. Without an account number
// it says to agree on cash.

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
	const actions: ButtonProps[] = [];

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
		<DashboardPage
			title={claim ? EUROS.format(claim.amount_cents / 100) : 'Declaratie'}
			crumb={claim?.description}
			facts={claim ? [{ text: `${claim.description} · ${claimant}` }] : []}
			tag={claim
				? {
					value: CLAIM_STATUSES[claim.status].label,
					tone: CLAIM_STATUSES[claim.status].tone,
				}
				: undefined}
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
											<dd className="money-facts-value">{LONG_DAY.format(new Date(claimData.claim.receipt_date))}</dd>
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
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const ClaimPageWithSearchParams = () => (
	<div className="claim">
		<Suspense>
			<ClaimPage />
		</Suspense>
	</div>
);

export default ClaimPageWithSearchParams;
