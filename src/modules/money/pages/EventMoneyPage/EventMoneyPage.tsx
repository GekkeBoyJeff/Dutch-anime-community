'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { formatDaysWithMonth } from '@/lib/formatDates';
import { COSTS_URL } from '@/lib/urls/buildMoneyUrls';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';
import { EVENT_KIND_LABELS } from '@/modules/events/lib/eventKinds';
import CostDrawer from '@/modules/money/components/CostDrawer/CostDrawer';
import MoneyList from '@/modules/money/components/MoneyList/MoneyList';
import { toClaimRow } from '@/modules/money/data/claims';
import { toCostRow, useRemoveCost, useSaveCost } from '@/modules/money/data/costs';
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
	const saveCost = useSaveCost();
	const removeCost = useRemoveCost();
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
				// The costs and the claims still on their way, newest first; on the same day the costs come first.
				const costRows = costs.map((cost) => toCostRow(cost, costsData.events, costsData.people, false, () => setCostInPanel(cost)));
				const claimRows = pendingClaims.map((claim) => toClaimRow(claim, costsData.events, costsData.people, false));
				const rows = [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());
				const hasRows = costsData.costs.length + costsData.pendingClaims.length > 0;

				return (
					<>
						<Card variant="outline">
							{hasRows && (
								<FilterBar
									filters={{
										items: COST_PAYER_FILTERS.map((choice) => ({
											...choice,
											count: countRows(choice.value),
										})),
										value: payer,
										variant: 'track',
										ariaLabel: 'Wie betaalde',
										onValueChange: setPayer,
									}}
								/>
							)}
							{rows.length > 0 && (
								<MoneyList
									items={rows}
									total={`Samen · ${costs.length} ${costs.length === 1 ? 'kost' : 'kosten'}`}
								/>
							)}
							{rows.length === 0 && (
								<EmptyState
									icon="euro"
									text={hasRows ? 'Geen kosten die hierbij passen.' : 'Nog geen kosten voor dit evenement.'}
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
