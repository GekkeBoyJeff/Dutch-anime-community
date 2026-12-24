'use client';

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { formatEuros } from '@/lib/formatEuros';
import { buildOwnClaimUrl, NEW_CLAIM_URL } from '@/lib/urls/buildOwnUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ListItem from '@/materials/components/ListItem/ListItem';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import { ownClaimsQuery } from '@/modules/me/data/ownClaims';
import { getMeHeader } from '@/modules/me/lib/getMeHeader';

/**
 * OwnClaimsPage is "Jij › Declaraties", at /dashboard/jij/declaraties/: the money you paid for DAC and get back, with
 * each claim and where it stands. Everyone from stand-staff up has this page; a plain member does not, because they do
 * not pay for DAC.
 *
 * What you still get, what was paid out this year, and each claim; "Nieuwe declaratie" starts with a photo of the
 * receipt.
 */
const OwnClaimsPage = () => {
	const { own } = useDashboard();
	const claims = useQuery(ownClaimsQuery(own.id));
	const thisYear = new Date().getFullYear();

	return (
		<div className="own-claims">
			<DashboardPage
				{...getMeHeader(own)}
				actions={[
					{
						value: 'Nieuwe declaratie',
						icon: 'plus',
						url: NEW_CLAIM_URL,
					},
				]}
				query={claims}
				failedText="Je declaraties zijn niet geladen."
			>
				{(loaded) => (
					<Columns>
						<Column
							span={{
								default: 6,
								desktop: 3,
							}}
						>
							<NumberTile
								label="Nog te ontvangen"
								value={loaded.toReceiveCents}
								format={formatEuros}
							/>
						</Column>
						<Column
							span={{
								default: 6,
								desktop: 3,
							}}
						>
							<NumberTile
								label={`Uitbetaald ${thisYear}`}
								value={loaded.paidThisYearCents}
								format={formatEuros}
							/>
						</Column>
						<Column
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							{loaded.items.length > 0 && (
								<Card variant="outline">
									<ul>
										{loaded.items.map((claim) => (
											<ListItem
												key={claim.id}
												mark={{
													icon: 'file',
													tone: 'muted',
												}}
												title={claim.description}
												sub={claim.eventName}
												tag={{
													value: claim.status.label,
													tone: claim.status.tone,
													isPill: true,
												}}
												url={buildOwnClaimUrl(claim.id)}
											/>
										))}
									</ul>
								</Card>
							)}
							{loaded.items.length === 0 && (
								<EmptyState
									icon="file"
									title="Nog geen declaraties"
									text="Betaalde je iets voor DAC? Maak een foto van de bon en dien hem in."
								/>
							)}
						</Column>
					</Columns>
				)}
			</DashboardPage>
		</div>
	);
};

export default OwnClaimsPage;
