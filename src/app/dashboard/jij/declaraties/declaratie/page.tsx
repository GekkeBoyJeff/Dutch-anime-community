'use client';

// 'use client' makes this page also run in the browser: it loads your claim there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { EUROS, buildClaimSteps } from '@/lib/loadMoney';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Timeline from '@/materials/dashboard/Timeline/Timeline';

import { ownClaimQuery } from './_data/loadOwnClaim';

import './own-claim.scss';

// "Jij › Declaraties" › one claim, at /dashboard/jij/declaraties/declaratie/?id=…: what you claimed and where it
// stands, from "Ingediend" through the treasurer's decision to "Betaald". A rejected claim shows why, with one button
// to send it again with a new photo.

// The site is a static export, so there is one built page for every claim: the claim comes from ?id= and is read in
// the browser.
const OwnClaimPage = () => {
	const searchParams = useSearchParams();
	const claimId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const claim = useQuery(ownClaimQuery(claimId, own.id));
	const ownClaim = claim.data;

	return (
		<div className="own-claim">
			<DashboardPage
				title={ownClaim ? EUROS.format(ownClaim.claim.amount_cents / 100) : 'Declaratie'}
				crumb={ownClaim?.claim.description}
				facts={ownClaim ? [{ text: `${ownClaim.claim.description} · ${ownClaim.eventName}` }] : []}
				query={claim}
				failedText="Je declaratie is niet geladen."
				missing={{
					title: 'Deze declaratie bestaat niet',
					text: 'Je ziet hier alleen je eigen declaraties.',
					action: {
						value: 'Naar je declaraties',
						url: '/dashboard/jij/declaraties/',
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
							<Timeline
								items={buildClaimSteps(loaded.claim, loaded.people, {
									kind: 'own',
									treasurerName: loaded.treasurerName,
								})}
							/>
						</Card>

						{loaded.claim.status === 'rejected' && (
							<div className="own-claim-again">
								<Button
									value="Nieuwe foto en opnieuw indienen"
									icon="camera"
									iconPosition="end"
									url={`/dashboard/jij/declaraties/nieuw/?opnieuw=${loaded.claim.id}`}
								/>
							</div>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const OwnClaimPageWithSearchParams = () => (
	<Suspense>
		<OwnClaimPage />
	</Suspense>
);

export default OwnClaimPageWithSearchParams;
