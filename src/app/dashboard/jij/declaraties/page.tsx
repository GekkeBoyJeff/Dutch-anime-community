'use client';

// 'use client' makes this page also run in the browser: it loads your claims there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { CLAIM_STATUSES, EUROS, loadMoneyEvents } from '@/lib/loadMoney';
import type { ClaimRow, MoneyEvent } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';

import './declaraties.scss';

// "Jij › Declaraties", at /dashboard/jij/declaraties/: the money you paid for DAC and get back, with each claim and
// where it stands. Everyone from stand-staff up has this page; a plain member does not, because they do not pay for
// DAC.

// The signed-in member's claims and the events they were for.
type OwnClaims = {
	claims: ClaimRow[];
	events: Map<number, MoneyEvent>;
};

const NEW_CLAIM_URL = '/dashboard/jij/declaraties/nieuw/';

// Loads the claims of whoever is signed in, newest first. Filtered on their own members row: with access to "Geld"
// the same select would return everyone's claims.
const loadOwnClaims = async (): Promise<OwnClaims> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Jij › Declaraties needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const memberResult = await supabase.from('members').select('id').eq('auth_user_id', session.user.id).single();

	if (memberResult.error) {
		throw memberResult.error;
	}

	const [claimsResult, events] = await Promise.all([
		supabase
			.from('expense_claims')
			.select('*')
			.eq('member_id', memberResult.data.id)
			.order('submitted_at', { ascending: false }),
		loadMoneyEvents(),
	]);

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	return {
		claims: claimsResult.data,
		events,
	};
};

// What you still get, what was paid out this year, and each claim; "Nieuwe declaratie" starts with a photo of the
// receipt.
const OwnClaimsPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [loaded, setLoaded] = useState<OwnClaims>();
	const [hasFailed, setHasFailed] = useState(false);
	const thisYear = new Date().getFullYear();

	const showClaims = useCallback(() => {
		loadOwnClaims()
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showClaims();
	}, [showClaims]);

	let toReceiveCents = 0;
	let paidCents = 0;

	for (const claim of loaded?.claims ?? []) {
		if (claim.status === 'open' || claim.status === 'approved') {
			toReceiveCents += claim.amount_cents;
		}

		if (claim.status === 'paid' && claim.paid_at && new Date(claim.paid_at).getFullYear() === thisYear) {
			paidCents += claim.amount_cents;
		}
	}

	return (
		<div className="jij-declaraties">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={[
					{
						value: 'Nieuwe declaratie',
						icon: 'plus',
						iconPosition: 'end',
						url: NEW_CLAIM_URL,
					},
				]}
			/>

			{hasFailed && (
				<InlineError
					text="Je declaraties zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showClaims();
					}}
				/>
			)}

			{loaded && (
				<Columns>
					<Column
						span={{
							default: 6,
							desktop: 3,
						}}
					>
						<NumberTile
							label="Nog te ontvangen"
							value={EUROS.format(toReceiveCents / 100)}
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
							value={EUROS.format(paidCents / 100)}
						/>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 6,
						}}
					>
						{loaded.claims.length > 0 && (
							<Card variant="outline">
								<ul className="money-own-claims">
									{loaded.claims.map((claim) => (
										<li key={claim.id}>
											<Interactive url={`/dashboard/jij/declaraties/declaratie/?id=${claim.id}`}>
												<span className="money-own-claim-icon">
													<Icon name="file" />
												</span>
												<span className="money-own-claim-text">
													<span className="body">{claim.description}</span>
													<span className="body is-caption">
														{claim.event_id === null ? 'Algemeen' : loaded.events.get(claim.event_id)?.name ?? 'Algemeen'}
													</span>
												</span>
												<Tag
													value={CLAIM_STATUSES[claim.status].label}
													tone={CLAIM_STATUSES[claim.status].tone}
													isPill
												/>
											</Interactive>
										</li>
									))}
								</ul>
							</Card>
						)}
						{loaded.claims.length === 0 && (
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
		</div>
	);
};

export default OwnClaimsPage;
