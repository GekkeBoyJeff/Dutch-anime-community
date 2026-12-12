'use client';

// EventMoneyPage is "Geld › Kosten" › one event, at /dashboard/geld/evenement/?id=…: every cost of one event (a con, a
// meetup), with the total, opened from its bar on "Kosten". A claim for the event shows from the moment it is
// submitted, but counts in "Samen" only once it is paid: then it is a cost.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { toClaimRow } from '@/data/money/claims';
import type { CostRow } from '@/data/money/costs';
import { toCostRow, useRemoveCost, useSaveCost } from '@/data/money/costs';
import { moneyEventCostsQuery } from '@/data/money/costsOfYear';
import type { LoadedMoneyEventCosts } from '@/data/money/costsOfYear';
import type { MoneyEvent } from '@/data/money/moneyEvents';
import { EVENT_KIND_LABELS } from '@/lib/events/eventKinds';
import { formatDate, getDutchDay } from '@/lib/formatDates';
import { COSTS_URL } from '@/lib/money/buildMoneyUrls';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import CostDrawer from '@/materials/dashboard/money/CostDrawer/CostDrawer';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';

// The days of an event: "21 november", or "21 en 22 november" for a con over two days, and "30 november en
// 1 december" when it crosses a month. A longer event reads "21 tot en met 23 november".
const formatEventDays = (event: MoneyEvent): string => {
	const first = event.startsAt;
	const last = event.endsAt ?? event.startsAt;

	if (getDutchDay(first) === getDutchDay(last)) {
		return formatDate(first, 'day');
	}

	const dayAfterFirst = new Date(first.getTime() + 24 * 60 * 60 * 1000);
	const joiner = getDutchDay(dayAfterFirst) === getDutchDay(last) ? 'en' : 'tot en met';
	const isSameMonth = getDutchDay(first).slice(0, 7) === getDutchDay(last).slice(0, 7);
	const firstText = isSameMonth ? formatDate(first, 'dayNumber') : formatDate(first, 'day');

	return `${firstText} ${joiner} ${formatDate(last, 'day')}`;
};

// The header: "Kosten" until the event has loaded (undefined), then its name, photo, days and kind. "Kosten toevoegen"
// shows unless the event does not exist (null).
const getEventCostsHeader = (loaded: LoadedMoneyEventCosts | null | undefined, onAddCost: () => void): DashboardPageHeader => {
	if (loaded === null) {
		return { title: 'Kosten' };
	}

	const addCost: HeaderAction = {
		value: 'Kosten toevoegen',
		icon: 'plus',
		iconPosition: 'end',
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
				text: formatEventDays(event),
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

// The site is a static export, so there is one built page for every event: the event comes from ?id= in the address
// and is read in the browser.
const EventMoneyPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const eventCosts = useQuery(moneyEventCostsQuery(eventId));
	const saveCost = useSaveCost();
	const removeCost = useRemoveCost();
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();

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
								isSaving={saveCost.isPending}
								isRemoving={removeCost.isPending}
								onClose={() => setCostInPanel(undefined)}
								onConfirm={(cost) => saveCost.mutate(cost, { onSuccess: () => setCostInPanel(undefined) })}
								onRemove={(cost) => removeCost.mutate(cost, { onSuccess: () => setCostInPanel(undefined) })}
							/>
						)}
					</>
				);
			}}
		</DashboardPage>
	);
};

export default EventMoneyPage;
