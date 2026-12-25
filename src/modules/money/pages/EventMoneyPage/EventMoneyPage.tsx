'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { formatDaysWithMonth } from '@/lib/formatDates';
import { COSTS_URL } from '@/lib/urls/buildMoneyUrls';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import { EVENT_KIND_LABELS } from '@/modules/events/lib/eventKinds';
import EventCostList from '@/modules/money/components/EventCostList/EventCostList';
import type { CostRow } from '@/modules/money/data/costs';
import type { LoadedMoneyEventCosts } from '@/modules/money/data/costsOfYear';
import { moneyEventCostsQuery } from '@/modules/money/data/costsOfYear';
import type { CostPayerFilter } from '@/modules/money/lib/describeCost';
import { COST_PAYER_FILTERS, isPaidBy } from '@/modules/money/lib/describeCost';

// The header: "Kosten" until the event has loaded (undefined), then its name, photo, days and kind. "Kosten toevoegen"
// shows unless the event does not exist (null).
const getEventCostsHeader = (loaded: LoadedMoneyEventCosts | null | undefined, onAddCost: () => void): DashboardPageHeader => {
	if (loaded === null) {
		return { title: 'Kosten' };
	}

	const addCost: HeaderAction = {
		value: 'Kosten toevoegen',
		icon: 'plus',
		onClick: onAddCost,
	};

	if (!loaded) {
		return {
			title: 'Kosten',
			actions: [addCost],
		};
	}

	const { event } = loaded;

	return {
		title: event.name,
		media: event.photoUrl ? { src: event.photoUrl } : undefined,
		facts: [
			{
				text: formatDaysWithMonth(event.startsAt, event.endsAt ?? event.startsAt),
				icon: 'calendar',
			},
		],
		tag: {
			value: EVENT_KIND_LABELS[event.kind],
			tone: 'purple',
		},
		actions: [addCost],
	};
};

/**
 * EventMoneyPage is "Geld › Kosten" › one event, at /dashboard/geld/evenement/?id=…: every cost of one event (a con, a
 * meetup), with the total, opened from its bar on "Kosten", and above it who paid: everything, what DAC paid itself or
 * the claims, each with how many rows it shows. A claim for the event shows from the moment it is submitted, but
 * counts in "Samen" only once it is paid: then it is a cost.
 *
 * The site is a static export, so there is one built page for every event: the event comes from ?id= in the address
 * and is read in the browser.
 */
const EventMoneyPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const eventCosts = useQuery(moneyEventCostsQuery(eventId));
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();
	const [payer, setPayer] = useState<CostPayerFilter>('all');

	return (
		<DashboardPage
			{...getEventCostsHeader(eventCosts.data, () => setCostInPanel(null))}
			query={eventCosts}
			failedText="De kosten van dit evenement zijn niet geladen."
			missing={{
				title: 'Dit evenement bestaat niet',
				text: 'Misschien is het verwijderd. Zijn kosten staan dan onder Algemeen.',
				action: {
					value: 'Naar Kosten',
					url: COSTS_URL,
				},
				size: 'page',
			}}
		>
			{(costsData) => {
				// How many rows each choice of who paid shows: the claims still on their way count as claims.
				const countRows = (choice: CostPayerFilter) => {
					const costCount = costsData.costs.filter((cost) => isPaidBy(cost.expense_claim_id !== null, choice)).length;

					return isPaidBy(true, choice) ? costCount + costsData.pendingClaims.length : costCount;
				};
				const costs = costsData.costs.filter((cost) => isPaidBy(cost.expense_claim_id !== null, payer));
				const pendingClaims = isPaidBy(true, payer) ? costsData.pendingClaims : [];
				const hasRows = costsData.costs.length + costsData.pendingClaims.length > 0;

				return (
					<>
						<EventCostList
							eventId={costsData.event.id}
							costs={costs}
							claims={pendingClaims}
							people={costsData.people}
							events={costsData.events}
							filters={hasRows ? {
								items: COST_PAYER_FILTERS.map((choice) => ({
									...choice,
									count: countRows(choice.value),
								})),
								value: payer,
								variant: 'track',
								ariaLabel: 'Wie betaalde',
								onValueChange: setPayer,
							} : undefined}
							costInPanel={costInPanel}
							onCostInPanelChange={setCostInPanel}
						/>
						<Hint
							icon="info"
							text="Een declaratie staat hier vanaf het indienen en telt mee in Samen zodra hij betaald is."
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default EventMoneyPage;
