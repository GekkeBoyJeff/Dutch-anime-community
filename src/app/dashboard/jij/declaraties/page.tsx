'use client';

// 'use client' makes this page also run in the browser: it loads your claims there, with your session.

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { EUROS } from '@/lib/loadMoney';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';

import { getMeHeader } from '../_parts/getMeHeader';

import { ownClaimsQuery } from './_data/loadOwnClaims';

import './own-claims.scss';

// "Jij › Declaraties", at /dashboard/jij/declaraties/: the money you paid for DAC and get back, with each claim and
// where it stands. Everyone from stand-staff up has this page; a plain member does not, because they do not pay for
// DAC.

const NEW_CLAIM_URL = '/dashboard/jij/declaraties/nieuw/';

// What you still get, what was paid out this year, and each claim; "Nieuwe declaratie" starts with a photo of the
// receipt.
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
						iconPosition: 'end',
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
								value={EUROS.format(loaded.toReceiveCents / 100)}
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
								value={EUROS.format(loaded.paidThisYearCents / 100)}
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
									<ul className="own-claims-list">
										{loaded.items.map((claim) => (
											<li
												key={claim.id}
												className="own-claims-row"
											>
												<Interactive url={`/dashboard/jij/declaraties/declaratie/?id=${claim.id}`}>
													<span className="own-claims-icon">
														<Icon name="file" />
													</span>
													<span className="own-claims-text">
														<span className="body">{claim.description}</span>
														<span className="body is-caption own-claims-sub">
															{claim.eventName}
														</span>
													</span>
													<Tag
														value={claim.status.label}
														tone={claim.status.tone}
														isPill
													/>
												</Interactive>
											</li>
										))}
									</ul>
								</Card>
							)}
							{loaded.items.length === 0 && (
								<EmptyState
									icon="file"
									title="Nog geen declaraties"
									text="Betaalde je iets voor DAC? Maak een foto van de bon en dien hem in."
									action={{
										value: 'Nieuwe declaratie',
										url: NEW_CLAIM_URL,
									}}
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
