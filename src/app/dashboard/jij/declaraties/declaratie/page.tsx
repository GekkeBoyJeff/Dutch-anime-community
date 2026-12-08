'use client';

// 'use client' makes this page also run in the browser: it loads your claim there, with your session.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { EUROS, buildClaimSteps, loadMoneyEvents, loadMoneyPeople } from '@/lib/loadMoney';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Timeline from '@/materials/dashboard/Timeline/Timeline';

import './declaratie.scss';

// "Jij › Declaraties" › one claim, at /dashboard/jij/declaraties/declaratie/?id=…: what you claimed and where it
// stands, from "Ingediend" through the treasurer's decision to "Betaald". A rejected claim shows why, with one button
// to send it again with a new photo.

// Everything the page shows about one of your own claims.
type OwnClaim = {
	claim: ClaimRow;
	eventName: string;
	// Who decided on it and who paid it, for "Afgekeurd door Eva".
	people: Map<number, MoneyPerson>;
	// The treasurer's first name, for "Eva kijkt ernaar".
	treasurerName?: string;
};

// What the page has: loading, the claim, no such claim of yours, or a failure.
type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; own: OwnClaim };

// Loads one claim. RLS gives a member only their own; Geld would get anyone's, but this page is for your own, so a
// claim of someone else counts as missing.
const loadOwnClaim = async (claimId: number): Promise<OwnClaim | undefined> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('A claim needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [claimResult, memberResult, treasurerResult, events] = await Promise.all([
		supabase.from('expense_claims').select('*').eq('id', claimId).maybeSingle(),
		supabase.from('members').select('id').eq('auth_user_id', session.user.id).single(),
		supabase.rpc('treasurer_name'),
		loadMoneyEvents(),
	]);

	if (claimResult.error) {
		throw claimResult.error;
	}

	if (memberResult.error) {
		throw memberResult.error;
	}

	const claim = claimResult.data;

	if (!claim || claim.member_id !== memberResult.data.id) {
		return undefined;
	}

	return {
		claim,
		eventName: claim.event_id === null ? 'Algemeen' : events.get(claim.event_id)?.name ?? 'Algemeen',
		people: await loadMoneyPeople([claim.decided_by, claim.paid_by]),
		treasurerName: treasurerResult.data ?? undefined,
	};
};

// The site is a static export, so there is one built page for every claim: the claim comes from ?id= and is read in
// the browser.
const OwnClaimPage = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const claimId = Number(searchParams.get('id'));
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });

	const showClaim = useCallback(() => {
		loadOwnClaim(claimId)
			.then((own) => setState(own ? {
				status: 'ready',
				own,
			} : { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [claimId]);

	useEffect(() => {
		showClaim();
	}, [showClaim]);

	if (state.status === 'missing') {
		return (
			<EmptyState
				amelia="peeking"
				title="Deze declaratie bestaat niet"
				text="Je ziet hier alleen je eigen declaraties."
				action={{
					value: 'Naar je declaraties',
					url: '/dashboard/jij/declaraties/',
				}}
				size="page"
			/>
		);
	}

	const own = state.status === 'ready' ? state.own : undefined;

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${pathname}?id=${claimId}`}
				title={own ? EUROS.format(own.claim.amount_cents / 100) : 'Declaratie'}
				crumb={own?.claim.description}
				facts={own ? [{ text: `${own.claim.description} · ${own.eventName}` }] : []}
			/>

			{state.status === 'failed' && (
				<InlineError
					text="Je declaratie is niet geladen."
					onRetry={() => {
						setState({ status: 'loading' });
						showClaim();
					}}
				/>
			)}

			{own && (
				<Card
					variant="outline"
					title="Status"
					className="jij-declaratie-status"
				>
					<Timeline
						items={buildClaimSteps(own.claim, own.people, {
							kind: 'own',
							treasurerName: own.treasurerName,
						})}
					/>
				</Card>
			)}

			{own?.claim.status === 'rejected' && (
				<div className="jij-declaratie-again">
					<Button
						value="Nieuwe foto en opnieuw indienen"
						icon="camera"
						iconPosition="end"
						url={`/dashboard/jij/declaraties/nieuw/?opnieuw=${own.claim.id}`}
					/>
				</div>
			)}
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const OwnClaimPageWithSearchParams = () => (
	<div className="jij-declaratie">
		<Suspense>
			<OwnClaimPage />
		</Suspense>
	</div>
);

export default OwnClaimPageWithSearchParams;
