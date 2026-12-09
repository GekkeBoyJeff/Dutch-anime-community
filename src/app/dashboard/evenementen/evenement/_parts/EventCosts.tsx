'use client';

// 'use client' makes this component also run in the browser: it loads the costs there, with the member's session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import type { LoadedEvent } from '@/lib/loadEvents';
import type { CostRow } from '@/lib/loadMoney';
import { toClaimRow, toCostRow } from '@/lib/loadMoney';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import CostDrawer from '@/materials/dashboard/CostDrawer/CostDrawer';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';

import { useRemoveCost } from '../../../_data/useRemoveCost';
import { useSaveCost } from '../../../_data/useSaveCost';
import { eventCostsTabQuery } from '../_data/loadEventCostsTab';

// The "Kosten" tab of an event: what it cost, the claims still open and what the event before it cost, then every cost
// and claim, newest first. Everyone on the event team sees it and adds costs here, also without access to "Geld";
// changing a cost and handling a claim stay with "Geld". It loads itself, and shows nothing while it loads.

type EventCostsProps = {
	// The event whose costs these are.
	loadedEvent: LoadedEvent;
	// Edit access to "Geld": a row then opens, to change a cost or to handle a claim, and a new cost may also go under
	// "Algemeen". Without it the rows are only read and a new cost is always for an event.
	canEditMoney: boolean;
};

// A claim counts as a cost once it is paid, so the open ones show in the list but in no total.
const EventCosts = ({
	loadedEvent,
	canEditMoney,
}: EventCostsProps) => {
	const costsTab = useQuery(eventCostsTabQuery(loadedEvent.event));
	const saveCost = useSaveCost();
	const removeCost = useRemoveCost();
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();
	const tab = costsTab.data;

	if (!tab && costsTab.isError) {
		return (
			<InlineError
				text="De kosten van dit evenement zijn niet geladen."
				onRetry={() => costsTab.refetch()}
			/>
		);
	}

	if (!tab) {
		return null;
	}

	const { costs, previous } = tab;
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
	const costRows = costs.costs.map((cost) => limitRow(toCostRow(cost, tab.events, costs.people, false, () => setCostInPanel(cost))));
	const claimRows = costs.openClaims.map((claim) => limitRow(toClaimRow(claim, tab.events, costs.people, false)));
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
					value={formatEuros(costs.totalCents)}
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
					value={String(costs.openClaims.length)}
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
						value={formatEuros(previous.totalCents)}
						context={previous.name}
					/>
				</Column>
			)}

			<Column
				span={12}
				className="event-costs-tools"
			>
				<Button
					size="small"
					value="Kosten toevoegen"
					icon="plus"
					iconPosition="end"
					onClick={() => setCostInPanel(null)}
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

			{costInPanel !== undefined && (
				<CostDrawer
					key={costInPanel?.id ?? 'new'}
					open
					cost={costInPanel ?? undefined}
					events={tab.events}
					defaultEventId={loadedEvent.event.id}
					isForEventsOnly={!canEditMoney}
					isPending={saveCost.isPending || removeCost.isPending}
					onClose={() => setCostInPanel(undefined)}
					onConfirm={(cost) => saveCost.mutate(cost, { onSuccess: () => setCostInPanel(undefined) })}
					onRemove={(cost) => removeCost.mutate(cost, { onSuccess: () => setCostInPanel(undefined) })}
				/>
			)}
		</Columns>
	);
};

export default EventCosts;
