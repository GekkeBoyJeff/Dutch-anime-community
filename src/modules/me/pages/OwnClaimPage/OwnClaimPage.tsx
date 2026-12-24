'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';

import { useDashboard } from '@/hooks/useDashboard';
import { animateListRows } from '@/lib/animateListRows';
import { formatEuros } from '@/lib/formatEuros';
import { buildClaimAgainUrl, OWN_CLAIMS_URL } from '@/lib/urls/buildOwnUrls';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import { ownClaimQuery } from '@/modules/me/data/ownClaims';
import { buildClaimSteps } from '@/modules/money/lib/buildClaimSteps';
import type { Tables } from '@/types/database.types';

// The header: "Declaratie" until the claim has loaded, or when it is not the member's own; then its amount, what it was
// for and for which event.
const getOwnClaimHeader = (ownClaim: { claim: Tables<'expense_claims'>; eventName: string } | null | undefined): DashboardPageHeader => {
	if (!ownClaim) {
		return { title: 'Declaratie' };
	}

	return {
		title: formatEuros(ownClaim.claim.amount_cents),
		crumb: ownClaim.claim.description,
		facts: [{ text: `${ownClaim.claim.description} · ${ownClaim.eventName}` }],
	};
};

/**
 * OwnClaimPage is "Jij › Declaraties" › one claim, at /dashboard/jij/declaraties/declaratie/?id=…: what you claimed and
 * where it stands, from "Ingediend" through the treasurer's decision to "Betaald". A rejected claim shows why, with one
 * button to send it again with a new photo. It only opens a claim of your own.
 *
 * The site is a static export, so there is one built page for every claim: the claim comes from ?id= and is read in
 * the browser.
 */
const OwnClaimPage = () => {
	const searchParams = useSearchParams();
	const claimId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const claim = useQuery(ownClaimQuery(claimId, own.id));

	return (
		<div className="own-claim">
			<DashboardPage
				{...getOwnClaimHeader(claim.data)}
				query={claim}
				failedText="Je declaratie is niet geladen."
				missing={{
					title: 'Deze declaratie bestaat niet',
					text: 'Je ziet hier alleen je eigen declaraties.',
					action: {
						value: 'Naar je declaraties',
						url: OWN_CLAIMS_URL,
					},
					size: 'page',
				}}
			>
				{(loaded) => (
					<>
						<Card
							variant="outline"
							title="Status"
							className="own-claim-status"
						>
							<ol ref={animateListRows}>
								{buildClaimSteps(loaded.claim, loaded.people, {
									kind: 'own',
									treasurerName: loaded.treasurerName,
								}).map(({ key, ...step }) => (
									<TimelineItem
										key={key}
										{...step}
									/>
								))}
							</ol>
						</Card>

						{loaded.claim.status === 'rejected' && (
							<div className="own-claim-again">
								<Button
									value="Nieuwe foto en opnieuw indienen"
									icon="camera"
									url={buildClaimAgainUrl(loaded.claim.id)}
								/>
							</div>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default OwnClaimPage;
