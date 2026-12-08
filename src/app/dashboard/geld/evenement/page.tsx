'use client';

// 'use client' makes this page also run in the browser: it loads the event's costs there, with your session.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { getDutchDay } from '@/lib/loadConvention';
import type { CostRow, MoneyEvent } from '@/lib/loadMoney';
import { LONG_DAY, toClaimRow, toCostRow } from '@/lib/loadMoney';
import { removeCost, saveCost } from '@/lib/saveCost';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import CostDrawer from '@/materials/dashboard/CostDrawer/CostDrawer';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';

import { moneyEventCostsQuery } from './_data/loadMoneyEventCosts';

// "Geld › Kosten" › one event, at /dashboard/geld/evenement/?id=…: every cost of one event (a con, a meetup), with the
// total, opened from its bar on "Kosten". A claim for the event shows from the moment it is submitted, but counts in
// "Samen" only once it is paid: then it is a cost.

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

// The site is a static export, so there is one built page for every event: the event comes from ?id= in the address
// and is read in the browser.
const EventCostsPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const queryClient = useQueryClient();
	const eventCosts = useQuery(moneyEventCostsQuery(eventId));
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();
	const loaded = eventCosts.data ?? undefined;
	// An event that does not exist has nothing to add costs to.
	const isMissing = eventCosts.data === null;

	// The panel saves the cost itself (saveCost) and says so in a toast; the page closes it and loads Geld again.
	const handleSaved = () => {
		setCostInPanel(undefined);
		queryClient.invalidateQueries({ queryKey: ['money'] });
	};

	return (
		<DashboardPage
			title={loaded?.event.name ?? 'Kosten'}
			media={loaded?.event.photoUrl ? { src: loaded.event.photoUrl } : undefined}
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
			actions={isMissing
				? []
				: [
					{
						value: 'Kosten toevoegen',
						icon: 'plus',
						iconPosition: 'end',
						onClick: () => setCostInPanel(null),
					},
				]}
			query={eventCosts}
			failedText="De kosten van dit evenement zijn niet geladen."
			missing={{
				title: 'Dit evenement bestaat niet',
				text: 'Misschien is het verwijderd. Zijn kosten staan dan onder Algemeen.',
				action: {
					value: 'Naar Kosten',
					url: '/dashboard/geld/',
				},
				size: 'page',
			}}
		>
			{(costsData) => {
				// The costs and the claims still on their way, newest first; on the same day the costs come first.
				const costRows = costsData.costs.map((cost) => toCostRow(cost, costsData.events, costsData.people, false, () => setCostInPanel(cost)));
				const claimRows = costsData.pendingClaims.map((claim) => toClaimRow(claim, costsData.events, costsData.people, false));
				const rows = [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());

				return (
					<>
						<Card variant="outline">
							{rows.length > 0 && (
								<MoneyList
									items={rows}
									total={`Samen · ${costsData.costs.length} ${costsData.costs.length === 1 ? 'kost' : 'kosten'}`}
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

						{costInPanel !== undefined && (
							<CostDrawer
								key={costInPanel?.id ?? 'new'}
								open
								cost={costInPanel ?? undefined}
								events={costsData.events}
								defaultEventId={costsData.event.id}
								onSave={saveCost}
								onRemove={removeCost}
								onClose={() => setCostInPanel(undefined)}
								onSaved={handleSaved}
							/>
						)}
					</>
				);
			}}
		</DashboardPage>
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
