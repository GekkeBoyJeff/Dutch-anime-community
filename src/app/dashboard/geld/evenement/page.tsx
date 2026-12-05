'use client';

// 'use client' makes this page also run in the browser: it loads the event's costs there, with your session.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getDutchDay } from '@/lib/loadConvention';
import type { ClaimRow, CostRow, MoneyEvent, MoneyPerson } from '@/lib/loadMoney';
import { loadMoneyEvents, loadMoneyPeople, LONG_DAY, toClaimRow, toCostRow } from '@/lib/loadMoney';
import { removeCost, saveCost } from '@/lib/saveCost';
import { getSupabase } from '@/lib/supabase';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import CostDrawer from '@/materials/dashboard/CostDrawer/CostDrawer';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';

import { buildClaimUrl } from '../buildClaimUrl';

import '../geld.scss';

// "Geld › Kosten" › one event, at /dashboard/geld/evenement/?id=…: every cost of one event (a con, a meetup), with the
// total, opened from its bar on "Kosten". A claim for the event shows from the moment it is submitted, but counts in
// "Samen" only once it is paid: then it is a cost.

// Everything the page shows about one event's money.
type MoneyEventCosts = {
	event: MoneyEvent;
	events: Map<number, MoneyEvent>;
	costs: CostRow[];
	// The claims for the event that are open or approved, not paid yet: in the list, but not in "Samen".
	pendingClaims: ClaimRow[];
	people: Map<number, MoneyPerson>;
};

// What the page has: loading, the costs, no such event, or a failure.
type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; loaded: MoneyEventCosts };

const KIND_LABELS: Record<MoneyEvent['kind'], string> = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
};

// "21", the day of the month on its own, for the first day of "21 en 22 november".
const DAY_OF_MONTH = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	timeZone: 'Europe/Amsterdam',
});

// The days of an event: "21 november", or "21 en 22 november" for a con over two days, and "30 november en
// 1 december" when it crosses a month. A longer event reads "21 tot en met 23 november".
const formatEventDays = (event: MoneyEvent): string => {
	const first = event.startsAt;
	const last = event.endsAt ?? event.startsAt;

	if (getDutchDay(first) === getDutchDay(last)) {
		return LONG_DAY.format(first);
	}

	const dayAfterFirst = new Date(first.getTime() + 24 * 60 * 60 * 1000);
	const joiner = getDutchDay(dayAfterFirst) === getDutchDay(last) ? 'en' : 'tot en met';
	const isSameMonth = getDutchDay(first).slice(0, 7) === getDutchDay(last).slice(0, 7);
	const firstText = isSameMonth ? DAY_OF_MONTH.format(first) : LONG_DAY.format(first);

	return `${firstText} ${joiner} ${LONG_DAY.format(last)}`;
};

// Loads one event, every cost booked on it over all years, and its claims that are not paid yet.
const loadMoneyEventCosts = async (eventId: number): Promise<MoneyEventCosts | undefined> => {
	const supabase = getSupabase();
	const [events, costsResult, claimsResult] = await Promise.all([
		loadMoneyEvents(),
		supabase
			.from('costs')
			.select('*, expense_claims (member_id)')
			.eq('event_id', eventId)
			.order('spent_on', { ascending: false })
			.order('id', { ascending: false }),
		supabase
			.from('expense_claims')
			.select('*')
			.eq('event_id', eventId)
			.in('status', ['open', 'approved']),
	]);

	if (costsResult.error) {
		throw costsResult.error;
	}

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	const event = events.get(eventId);

	if (!event) {
		return undefined;
	}

	return {
		event,
		events,
		costs: costsResult.data,
		pendingClaims: claimsResult.data,
		people: await loadMoneyPeople([
			...costsResult.data.map((cost) => cost.expense_claims?.member_id ?? null),
			...claimsResult.data.map((claim) => claim.member_id),
		]),
	};
};

// The site is a static export, so there is one built page for every event: the event comes from ?id= in the address
// and is read in the browser.
const EventCostsPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();

	const showCosts = useCallback(() => {
		loadMoneyEventCosts(eventId)
			.then((loaded) => setState(loaded ? {
				status: 'ready',
				loaded,
			} : { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [eventId]);

	useEffect(() => {
		showCosts();
	}, [showCosts]);

	const handleSaved = () => {
		setCostInPanel(undefined);
		showCosts();
	};

	const handleSelect = (cost: CostRow) => {
		if (cost.expense_claim_id !== null) {
			router.push(buildClaimUrl(cost.expense_claim_id));
			return;
		}

		setCostInPanel(cost);
	};

	if (state.status === 'missing') {
		return (
			<EmptyState
				amelia="peeking"
				title="Dit evenement bestaat niet"
				text="Misschien is het verwijderd. Zijn kosten staan dan onder Algemeen."
				action={{
					value: 'Naar Kosten',
					url: '/dashboard/geld/',
				}}
				size="page"
			/>
		);
	}

	// The costs and the claims still on their way, newest first; on the same day the costs come first.
	const buildCostRows = (loaded: MoneyEventCosts): MoneyListRow[] => {
		const costRows = loaded.costs.map((cost) => toCostRow(cost, loaded.events, loaded.people, false, () => handleSelect(cost)));
		const claimRows = loaded.pendingClaims.map((claim) => toClaimRow(claim, loaded.events, loaded.people, false, () => router.push(buildClaimUrl(claim.id))));

		return [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());
	};

	const loaded = state.status === 'ready' ? state.loaded : undefined;
	const rows = loaded ? buildCostRows(loaded) : [];

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${pathname}?id=${eventId}`}
				title={loaded?.event.name ?? 'Kosten'}
				pictureUrl={loaded?.event.photoUrl}
				facts={loaded
					? [
						{
							text: formatEventDays(loaded.event),
							icon: 'calendar',
						},
					]
					: []}
				tag={loaded
					? {
						value: KIND_LABELS[loaded.event.kind],
						tone: 'purple',
					}
					: undefined}
				actions={[
					{
						value: 'Kosten toevoegen',
						icon: 'plus',
						iconPosition: 'end',
						onClick: () => setCostInPanel(null),
					},
				]}
			/>

			{state.status === 'failed' && (
				<InlineError
					text="De kosten van dit evenement zijn niet geladen."
					onRetry={() => {
						setState({ status: 'loading' });
						showCosts();
					}}
				/>
			)}

			{loaded && (
				<>
					<Card variant="outline">
						{rows.length > 0 && (
							<MoneyList
								items={rows}
								total={`Samen · ${loaded.costs.length} ${loaded.costs.length === 1 ? 'kost' : 'kosten'}`}
							/>
						)}
						{rows.length === 0 && (
							<EmptyState
								icon="euro"
								text="Nog geen kosten voor dit evenement."
							/>
						)}
					</Card>
					<Hint
						icon="info"
						text="Een declaratie staat hier vanaf het indienen en telt mee in Samen zodra hij betaald is."
					/>
				</>
			)}

			{costInPanel !== undefined && loaded && (
				<CostDrawer
					key={costInPanel?.id ?? 'new'}
					open
					cost={costInPanel ?? undefined}
					events={loaded.events}
					defaultEventId={loaded.event.id}
					onSave={saveCost}
					onRemove={removeCost}
					onClose={() => setCostInPanel(undefined)}
					onSaved={handleSaved}
				/>
			)}
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const EventCostsPageWithSearchParams = () => (
	<Suspense>
		<EventCostsPage />
	</Suspense>
);

export default EventCostsPageWithSearchParams;
