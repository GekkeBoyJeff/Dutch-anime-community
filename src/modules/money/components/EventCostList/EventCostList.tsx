import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { SegmentedControlProps } from '@/materials/forms/SegmentedControl/SegmentedControl';
import CostDrawer from '@/modules/money/components/CostDrawer/CostDrawer';
import MoneyList from '@/modules/money/components/MoneyList/MoneyList';
import type { MoneyListRow } from '@/modules/money/components/MoneyList/MoneyList';
import type { ClaimSummary } from '@/modules/money/data/claims';
import { toCostAndClaimRows } from '@/modules/money/data/costs';
import type { CostRow } from '@/modules/money/data/costs';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import type { PeopleNames } from '@/modules/money/data/moneyPeople';
import type { CostPayerFilter } from '@/modules/money/lib/describeCost';

export type EventCostListProps = {
	// The event whose costs these are: a new cost starts on it.
	eventId: number;
	// Its costs, with who claimed a paid claim among them.
	costs: CostRow[];
	// Its claims not paid yet: in the list, but in no total.
	claims: ClaimSummary[];
	// Who claimed, by member id, for the line under a claim.
	people: PeopleNames;
	// Every event a cost can be booked on, for the panel.
	events: Map<number, MoneyEvent>;
	// The choice of who paid above the rows, given only when there are rows to choose from: an empty list then says that
	// nothing fits the choice. Defaults to none.
	filters?: SegmentedControlProps<CostPayerFilter>;
	// Without "Geld": a row is only read, and a new cost is only for an event (the panel leaves out "Algemeen"). Defaults
	// to false.
	isForEventsOnly?: boolean;
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	costInPanel?: CostRow | null;
	// Called with the cost a row opens, and with undefined when the panel closes.
	onCostInPanelChange: (cost: CostRow | undefined) => void;
};

/**
 * EventCostList is the costs of one event in a card, newest first, with the claims still on their way, and the panel
 * that adds or changes a cost: the event's own "Kosten" tab and its page in "Geld" both show it. The screen that places
 * it says which cost is in the panel, so its own "Kosten toevoegen" opens the same panel.
 */
const EventCostList = ({
	eventId,
	costs,
	claims,
	people,
	events,
	filters,
	isForEventsOnly = false,
	costInPanel,
	onCostInPanelChange,
}: EventCostListProps) => {
	// Without "Geld" a row only reads: a cost does not open, and a claim does not lead to its page in "Geld".
	const limitRow = (row: MoneyListRow): MoneyListRow => (isForEventsOnly ? {
		...row,
		url: undefined,
		onSelect: undefined,
	} : row);
	const rows = toCostAndClaimRows(costs, claims, events, people, false, onCostInPanelChange).map(limitRow);

	return (
		<>
			<Card variant="outline">
				{filters && <FilterBar filters={filters} />}
				{rows.length > 0 && (
					<MoneyList
						items={rows}
						total={`Samen · ${costs.length} ${costs.length === 1 ? 'kost' : 'kosten'}`}
					/>
				)}
				{rows.length === 0 && (
					<EmptyState
						icon="euro"
						text={filters ? 'Geen kosten die hierbij passen.' : 'Nog geen kosten voor dit evenement.'}
					/>
				)}
			</Card>

			{costInPanel !== undefined && (
				<CostDrawer
					key={costInPanel?.id ?? 'new'}
					open
					cost={costInPanel ?? undefined}
					events={events}
					defaultEventId={eventId}
					isForEventsOnly={isForEventsOnly}
					onClose={() => onCostInPanelChange(undefined)}
				/>
			)}
		</>
	);
};

export default EventCostList;
