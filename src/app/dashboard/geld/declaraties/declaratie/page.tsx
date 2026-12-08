'use client';

// 'use client' makes this page also run in the browser: it loads the claim there, with your session.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import {
	CLAIM_STATUSES,
	EUROS,
	LONG_DAY,
	buildClaimSteps,
	getFirstName,
	loadMoneyEvents,
	loadMoneyPeople,
	loadReceiptUrl,
	maskIban,
} from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import Timeline from '@/materials/dashboard/Timeline/Timeline';

import Receipt from '../../Receipt';
import RejectDialog from '../RejectDialog';

import '../../geld.scss';
import './declaratie.scss';

// "Geld › Declaraties" › one claim, at /dashboard/geld/declaraties/declaratie/?id=…: its receipt, its details and its
// steps, with "Afkeuren", "Goedkeuren" or "Op betaald zetten" depending on where it stands. Without an account number
// it says to agree on cash.

// Everything the page shows about one claim.
type LoadedClaim = {
	claim: ClaimRow;
	eventName: string;
	people: Map<number, MoneyPerson>;
	receiptUrl?: string;
	viewerMemberId: number;
};

// What the page has: loading, the claim, no such claim (or one the viewer may not see), or a failure.
type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; loaded: LoadedClaim };

// Loads one claim with its event, its people, a link to its receipt and who is looking.
const loadClaim = async (claimId: number): Promise<LoadedClaim | undefined> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('A claim needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [claimResult, viewerResult, events] = await Promise.all([
		supabase.from('expense_claims').select('*').eq('id', claimId).maybeSingle(),
		supabase.from('members').select('id').eq('auth_user_id', session.user.id).single(),
		loadMoneyEvents(),
	]);

	if (claimResult.error) {
		throw claimResult.error;
	}

	if (viewerResult.error) {
		throw viewerResult.error;
	}

	const claim = claimResult.data;

	if (!claim) {
		return undefined;
	}

	const [people, receiptUrl] = await Promise.all([
		loadMoneyPeople([claim.member_id, claim.decided_by, claim.paid_by]),
		loadReceiptUrl(claim.receipt_path),
	]);

	return {
		claim,
		eventName: claim.event_id === null ? 'Algemeen' : events.get(claim.event_id)?.name ?? 'Algemeen',
		people,
		receiptUrl,
		viewerMemberId: viewerResult.data.id,
	};
};

// The site is a static export, so there is one built page for every claim: the claim comes from ?id= and is read in
// the browser.
const ClaimPage = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const claimId = Number(searchParams.get('id'));
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [isRejecting, setIsRejecting] = useState(false);

	const showClaim = useCallback(() => {
		loadClaim(claimId)
			.then((loaded) => setState(loaded ? {
				status: 'ready',
				loaded,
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
				text="Of je mag hem niet zien."
				action={{
					value: 'Naar Declaraties',
					url: '/dashboard/geld/declaraties/',
				}}
				size="page"
			/>
		);
	}

	const loaded = state.status === 'ready' ? state.loaded : undefined;
	const claim = loaded?.claim;
	const claimant = claim ? loaded?.people.get(claim.member_id)?.name ?? 'Verwijderd lid' : '';
	// Nobody decides on their own claim; the database refuses it too. Paying it after someone else approved it is fine.
	const isOwn = claim?.member_id === loaded?.viewerMemberId;

	const handleApprove = async () => {
		const { error } = await getSupabase().rpc('approve_expense_claim', { target_claim: claimId });

		if (error) {
			notify({
				type: 'error',
				title: 'Niet goedgekeurd. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: 'Goedgekeurd. Hij staat nu onder Te betalen.' });
		showClaim();
	};

	const handlePay = async () => {
		const { error } = await getSupabase().rpc('mark_expense_claims_paid', { target_claims: [claimId] });

		if (error) {
			notify({
				type: 'error',
				title: 'Niet op betaald gezet. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `Op betaald gezet. ${getFirstName(claimant)} krijgt een melding.` });
		showClaim();
	};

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
			onClick: handleApprove,
		});
	}

	if (claim?.status === 'approved') {
		actions.push({
			value: 'Op betaald zetten',
			icon: 'check',
			iconPosition: 'end',
			onClick: handlePay,
		});
	}

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${pathname}?id=${claimId}`}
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
			/>

			{state.status === 'failed' && (
				<InlineError
					text="Deze declaratie is niet geladen."
					onRetry={() => {
						setState({ status: 'loading' });
						showClaim();
					}}
				/>
			)}

			{loaded && claim && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 5,
						}}
					>
						<Card
							variant="outline"
							title="Bon"
							action={loaded.receiptUrl
								? {
									value: 'Openen',
									url: loaded.receiptUrl,
									target: '_blank',
								}
								: undefined}
						>
							<Receipt path={claim.receipt_path} />
						</Card>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<div className="geld-declaratie-stack">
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
										<dd className="money-facts-value">{loaded.eventName}</dd>
									</div>
									<div className="money-facts-row">
										<dt className="money-facts-label">Datum op de bon</dt>
										<dd className="money-facts-value">{LONG_DAY.format(new Date(claim.receipt_date))}</dd>
									</div>
									<div className="money-facts-row">
										<dt className="money-facts-label">Rekening</dt>
										<dd className="money-facts-value">{claim.iban ? maskIban(claim.iban) : 'Niet opgegeven'}</dd>
									</div>
								</dl>
								{!claim.iban && claim.status !== 'paid' && (
									<Hint
										icon="info"
										text={`${getFirstName(claimant)} gaf geen rekeningnummer. Spreek af hoe je betaalt, bijvoorbeeld contant op de stand.`}
									/>
								)}
								{isOwn && claim.status === 'open' && (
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
									items={buildClaimSteps(claim, loaded.people, {
										kind: 'money',
										memberId: loaded.viewerMemberId,
									})}
								/>
							</Card>
						</div>
					</Column>
				</Columns>
			)}

			{isRejecting && claim && loaded && (
				<RejectDialog
					claim={claim}
					claimantName={claimant}
					eventName={loaded.eventName}
					onClose={() => setIsRejecting(false)}
					onRejected={() => {
						setIsRejecting(false);
						showClaim();
					}}
				/>
			)}
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const ClaimPageWithSearchParams = () => (
	<div className="geld-declaratie">
		<Suspense>
			<ClaimPage />
		</Suspense>
	</div>
);

export default ClaimPageWithSearchParams;
