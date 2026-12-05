'use client';

// 'use client' makes this component also run in the browser: it loads the costs there, with the member's session.

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import type { LoadedEvent } from '@/lib/loadEvents';
import type { CostRow, MoneyEvent } from '@/lib/loadMoney';
import { CLAIM_STATUSES, COST_CATEGORIES, EUROS, getFirstName, loadMoneyEvents } from '@/lib/loadMoney';
import { removeCost, saveCost } from '@/lib/saveCost';
import { getSupabase } from '@/lib/supabase';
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

import type { EventCost, EventCosts as LoadedCosts } from './loadEventCosts';
import { loadEventCosts } from './loadEventCosts';

// The "Kosten" tab of an event: what it cost, the claims still open and what the event before it cost, then every cost
// and claim, newest first. Everyone on the event team sees it and adds costs here, also without access to "Geld";
// changing a cost and handling a claim stay with "Geld".

type EventCostsProps = {
	// The event whose costs these are.
	loadedEvent: LoadedEvent;
	// Edit access to "Geld": a row then opens, to change a cost or to handle a claim, and a new cost may also go under
	// "Algemeen". Without it the rows are only read and a new cost is always for an event.
	canEditMoney: boolean;
};

// Everything the tab shows: the costs and claims, the event before it of the same kind, and the events a cost can be
// booked on.
type EventCostsData = {
	costs: LoadedCosts;
	previous?: {
		name: string;
		totalCents: number;
	};
	events: Map<number, MoneyEvent>;
};

// The events a cost can be for, and what the event before this one of the same kind cost (a con compares with the
// con before it). Its costs are read the same way as this event's.
const loadTab = async (loadedEvent: LoadedEvent): Promise<EventCostsData> => {
	const { event } = loadedEvent;
	const [costs, events, previousResult] = await Promise.all([
		loadEventCosts(event.id),
		loadMoneyEvents(),
		getSupabase()
			.from('events')
			.select('id, name')
			.eq('kind', event.kind)
			.lt('starts_at', event.starts_at)
			.order('starts_at', { ascending: false })
			.limit(1)
			.maybeSingle(),
	]);

	if (previousResult.error) {
		throw previousResult.error;
	}

	if (!previousResult.data) {
		return {
			costs,
			events,
		};
	}

	const previousCosts = await loadEventCosts(previousResult.data.id);

	return {
		costs,
		previous: {
			name: previousResult.data.name,
			totalCents: previousCosts.totalCents,
		},
		events,
	};
};

// A claim counts as a cost once it is paid, so the open ones show in the list but in no total.
const EventCosts = ({
	loadedEvent,
	canEditMoney,
}: EventCostsProps) => {
	const router = useRouter();
	const [tab, setTab] = useState<EventCostsData>();
	const [hasFailed, setHasFailed] = useState(false);
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<EventCost | null>();

	// useCallback keeps this the same function until the event changes, so the effect below loads once per event.
	const showCosts = useCallback(() => {
		loadTab(loadedEvent)
			.then((result) => {
				setTab(result);
				setHasFailed(false);
			})
			.catch(() => setHasFailed(true));
	}, [loadedEvent]);

	useEffect(() => {
		showCosts();
	}, [showCosts]);

	if (hasFailed) {
		return (
			<InlineError
				text="De kosten van dit evenement zijn niet geladen."
				onRetry={showCosts}
			/>
		);
	}

	if (!tab) {
		return null;
	}

	const { costs, previous } = tab;
	let openCents = 0;

	for (const claim of costs.openClaims) {
		openCents += claim.amount_cents;
	}

	const handleSaved = () => {
		setCostInPanel(undefined);
		showCosts();
	};

	const openClaimPage = (claimId: number) => router.push(`/dashboard/geld/declaraties/declaratie/?id=${claimId}`);
	const costRows: MoneyListRow[] = costs.costs.map((cost) => {
		const claim = costs.claims.find((each) => each.claim_id === cost.expense_claim_id);
		// Who paid: the member whose claim it was, else the DAC account or cash.
		let paidBy = cost.paid_with === 'cash' ? 'Contant' : 'DAC-rekening';
		let onSelect: (() => void) | undefined;

		if (claim) {
			paidBy = getFirstName(claim.name);
		}

		if (canEditMoney) {
			onSelect = claim ? () => openClaimPage(claim.claim_id) : () => setCostInPanel(cost);
		}

		return {
			key: `cost-${cost.id}`,
			date: new Date(cost.spent_on),
			title: cost.description,
			sub: paidBy,
			note: claim
				? {
					text: 'declaratie betaald',
					tone: 'good',
				}
				: undefined,
			// A paid claim has no category until the treasurer gives it one.
			category: cost.category
				? {
					value: COST_CATEGORIES[cost.category].label,
					color: COST_CATEGORIES[cost.category].color,
				}
				: {
					value: 'Declaratie',
					color: 'light-grey',
				},
			amountCents: cost.amount_cents,
			onSelect,
		};
	});
	const claimRows: MoneyListRow[] = costs.openClaims.map((claim) => ({
		key: `claim-${claim.claim_id}`,
		date: new Date(claim.receipt_date),
		title: claim.description,
		sub: getFirstName(claim.name),
		note: {
			text: `declaratie ${CLAIM_STATUSES[claim.status].label.toLowerCase()}`,
			tone: 'waiting',
		},
		category: {
			value: 'Declaratie',
			color: 'light-grey',
		},
		amountCents: claim.amount_cents,
		isPending: true,
		onSelect: canEditMoney ? () => openClaimPage(claim.claim_id) : undefined,
	}));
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
					value={EUROS.format(costs.totalCents / 100)}
					context={costs.costs.length === 1 ? '1 kost' : `${costs.costs.length} kosten`}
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
					context={costs.openClaims.length > 0 ? `Samen ${EUROS.format(openCents / 100)}` : 'Niets open'}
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
						value={EUROS.format(previous.totalCents / 100)}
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
							total={`Samen · ${costs.costs.length === 1 ? '1 kost' : `${costs.costs.length} kosten`}`}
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
					// The drawer reads who claimed a paid claim from this; it changes only costs DAC paid itself here.
					cost={costInPanel ? { ...costInPanel, expense_claims: null } satisfies CostRow : undefined}
					events={tab.events}
					defaultEventId={loadedEvent.event.id}
					isForEventsOnly={!canEditMoney}
					onSave={saveCost}
					onRemove={removeCost}
					onClose={() => setCostInPanel(undefined)}
					onSaved={handleSaved}
				/>
			)}
		</Columns>
	);
};

export default EventCosts;
