import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import { eventCostsTabQuery } from '@/modules/events/data/eventCosts';
import type { LoadedEvent } from '@/modules/events/data/events';
import EventCostList from '@/modules/money/components/EventCostList/EventCostList';
import type { CostRow } from '@/modules/money/data/costs';

export type EventCostsProps = {
	// The event whose costs these are.
	loadedEvent: LoadedEvent;
	// Edit access to "Geld": a row then opens, to change a cost or to handle a claim, and a new cost may also go under
	// "Algemeen". Without it the rows are only read and a new cost is always for an event.
	canEditMoney: boolean;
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
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();

	return (
		<QueryContent
			query={costsTab}
			failedText="De kosten van dit evenement zijn niet geladen."
		>
			{({ costs, previous, events }) => {
				const costCount = costs.costs.length === 1 ? '1 kost' : `${costs.costs.length} kosten`;
				let openCents = 0;

				for (const claim of costs.openClaims) {
					openCents += claim.amount_cents;
				}

				return (
					<Columns className="event-costs">
						<Column span={{ tablet: 4 }}>
							<NumberTile
								label="Kosten"
								value={costs.totalCents}
								format={formatEuros}
								context={costCount}
							/>
						</Column>
						<Column span={{ tablet: 4 }}>
							<NumberTile
								label="Declaraties open"
								value={costs.openClaims.length}
								context={costs.openClaims.length > 0 ? `Samen ${formatEuros(openCents)}` : 'Niets open'}
							/>
						</Column>
						{previous && (
							<Column span={{ tablet: 4 }}>
								<NumberTile
									label="Vorige keer"
									value={previous.totalCents}
									format={formatEuros}
									context={previous.name}
								/>
							</Column>
						)}

						<Column className="event-costs-tools">
							<Button
								value="Kosten toevoegen"
								icon="plus"
								onClick={() => setCostInPanel(null)}
							/>
						</Column>

						<Column>
							<EventCostList
								eventId={loadedEvent.event.id}
								costs={costs.costs}
								claims={costs.openClaims}
								people={costs.people}
								events={events}
								isForEventsOnly={!canEditMoney}
								costInPanel={costInPanel}
								onCostInPanelChange={setCostInPanel}
							/>
						</Column>
					</Columns>
				);
			}}
		</QueryContent>
	);
};

export default EventCosts;
