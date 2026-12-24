import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import { eventCostsTabQuery } from '@/modules/events/data/eventCosts';
import type { LoadedEventCostsTab } from '@/modules/events/data/eventCosts';
import type { LoadedEvent } from '@/modules/events/data/events';
import CostDrawer from '@/modules/money/components/CostDrawer/CostDrawer';
import MoneyList from '@/modules/money/components/MoneyList/MoneyList';
import type { MoneyListRow } from '@/modules/money/components/MoneyList/MoneyList';
import { toClaimRow } from '@/modules/money/data/claims';
import { toCostRow, useRemoveCost, useSaveCost } from '@/modules/money/data/costs';
import type { CostRow } from '@/modules/money/data/costs';

export type EventCostsProps = {
	// The event whose costs these are.
	loadedEvent: LoadedEvent;
	// Edit access to "Geld": a row then opens, to change a cost or to handle a claim, and a new cost may also go under
	// "Algemeen". Without it the rows are only read and a new cost is always for an event.
	canEditMoney: boolean;
};

type EventCostOverviewProps = {
	// The loaded tab: the costs and claims, the event before it, and the events a cost can be booked on.
	eventCosts: LoadedEventCostsTab;
	// Edit access to "Geld": the rows then open.
	canEditMoney: boolean;
	// Called by "Kosten toevoegen".
	onAddCost: () => void;
	// Called with the cost a row opens.
	onSelectCost: (cost: CostRow) => void;
};

// The loaded "Kosten" tab: the three numbers, "Kosten toevoegen" and every cost and claim, newest first.
const EventCostOverview = ({
	eventCosts,
	canEditMoney,
	onAddCost,
	onSelectCost,
}: EventCostOverviewProps) => {
	const { costs, previous } = eventCosts;
	const costCount = costs.costs.length === 1 ? '1 kost' : `${costs.costs.length} kosten`;
	let openCents = 0;

	for (const claim of costs.openClaims) {
		openCents += claim.amount_cents;
	}

	// Without "Geld" a row only reads: a cost does not open, and a claim does not lead to its page in "Geld".
	const limitRow = (row: MoneyListRow): MoneyListRow => (canEditMoney ? row : {
		...row,
		url: undefined,
		onSelect: undefined,
	});
	const costRows = costs.costs.map((cost) => limitRow(toCostRow(cost, eventCosts.events, costs.people, false, () => onSelectCost(cost))));
	// A claim counts as a cost once it is paid, so the open ones show in the list but in no total.
	const claimRows = costs.openClaims.map((claim) => limitRow(toClaimRow(claim, eventCosts.events, costs.people, false)));
	// Newest first, the costs and the claims together.
	const rows = [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());

	return (
		<Columns className="event-costs">
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Kosten"
					value={costs.totalCents}
					format={formatEuros}
					context={costCount}
				/>
			</Column>
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Declaraties open"
					value={costs.openClaims.length}
					context={costs.openClaims.length > 0 ? `Samen ${formatEuros(openCents)}` : 'Niets open'}
				/>
			</Column>
			{previous && (
				<Column
					span={{
						default: 12,
						tablet: 4,
					}}
				>
					<NumberTile
						label="Vorige keer"
						value={previous.totalCents}
						format={formatEuros}
						context={previous.name}
					/>
				</Column>
			)}

			<Column
				span={12}
				className="event-costs-tools"
			>
				<Button
					value="Kosten toevoegen"
					icon="plus"
					onClick={onAddCost}
				/>
			</Column>

			<Column span={12}>
				<Card variant="outline">
					{rows.length > 0 && (
						<MoneyList
							items={rows}
							total={`Samen · ${costCount}`}
						/>
					)}
					{rows.length === 0 && (
						<EmptyState
							icon="euro"
							text="Nog geen kosten voor dit evenement."
						/>
					)}
				</Card>
			</Column>
		</Columns>
	);
};

/**
 * EventCosts is the "Kosten" tab of an event: what it cost, the claims still open and what the event before it cost,
 * then every cost and claim, newest first. Everyone on the event team sees it and adds costs here, also without access
 * to "Geld"; changing a cost and handling a claim stay with "Geld". It loads itself, and shows nothing while it loads.
 */
const EventCosts = ({
	loadedEvent,
	canEditMoney,
}: EventCostsProps) => {
	const costsTab = useQuery(eventCostsTabQuery(loadedEvent.event));
	const saveCost = useSaveCost();
	const removeCost = useRemoveCost();
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();

	return (
		<QueryContent
			query={costsTab}
			failedText="De kosten van dit evenement zijn niet geladen."
		>
			{(eventCosts) => (
				<>
					<EventCostOverview
						eventCosts={eventCosts}
						canEditMoney={canEditMoney}
						onAddCost={() => setCostInPanel(null)}
						onSelectCost={setCostInPanel}
					/>

					{costInPanel !== undefined && (
						<CostDrawer
							key={costInPanel?.id ?? 'new'}
							open
							cost={costInPanel ?? undefined}
							events={eventCosts.events}
							defaultEventId={loadedEvent.event.id}
							isForEventsOnly={!canEditMoney}
							isSaving={saveCost.isPending}
							isRemoving={removeCost.isPending}
							onClose={() => setCostInPanel(undefined)}
							onConfirm={(cost) => saveCost.mutate(cost, { onSuccess: () => setCostInPanel(undefined) })}
							onRemove={(cost) => removeCost.mutate(cost, { onSuccess: () => setCostInPanel(undefined) })}
						/>
					)}
				</>
			)}
		</QueryContent>
	);
};

export default EventCosts;
