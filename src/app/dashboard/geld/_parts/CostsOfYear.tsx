import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { toClaimRow } from '@/data/money/claims';
import type { CostRow } from '@/data/money/costs';
import { toCostRow } from '@/data/money/costs';
import type { MoneyEvent } from '@/data/money/moneyEvents';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import { classNames } from '@/lib/classNames';
import { formatEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { costsOfYearQuery } from '../_data/costsOfYear';
import { getCostGroup } from '../_data/getCostGroup';
import type { CostGroupKey } from '../_data/getCostGroup';

import { formatSignedEuros } from './formatSignedEuros';

// One year on "Geld › Kosten": the year switch with the year's total and its bars per con, "Meetups" and "Algemeen",
// the year in four numbers beside it, then every cost in a list. It loads the year itself, so a year that fails to
// load keeps the switch on screen, with a retry under it. The switch sits in the year's own card.

type CostsOfYearProps = {
	// The events a cost can be for, to group the costs and name their event.
	events: Map<number, MoneyEvent>;
	// Called with a cost DAC paid itself when its row is clicked; the page opens it to change it.
	onSelectCost: (cost: CostRow) => void;
};

// What the list shows: one group (getCostGroup), or all of them.
type CostGroupFilter = CostGroupKey | 'all';

// One bar: a con, "Meetups" or "Algemeen", with what it cost and the con's id to open its own costs.
type CostBar = {
	// The group's key (getCostGroup), which the list below filters by.
	key: CostGroupKey;
	label: string;
	cents: number;
	// Where the bar leads: the con's own costs. Without it, the bar filters the list below.
	url?: string;
};

// The list shows this many costs, and "Meer laden" this many more.
const PAGE_SIZE = 20;

const YEAR_OVERVIEW_URL = '/dashboard/geld/jaaroverzicht/';

// The bars of "Waar het heen ging": one per con, "Meetups" and "Algemeen", the most expensive first.
const buildCostBars = (costs: CostRow[], events: Map<number, MoneyEvent>): CostBar[] => {
	const bars = new Map<CostGroupKey, CostBar>();

	for (const cost of costs) {
		const group = getCostGroup(cost.event_id, events);
		const event = cost.event_id === null ? undefined : events.get(cost.event_id);
		const bar = bars.get(group.key) ?? {
			key: group.key,
			label: group.label,
			cents: 0,
			url: event?.kind === 'con' ? `/dashboard/geld/evenement/?id=${event.id}` : undefined,
		};

		bar.cents += cost.amount_cents;
		bars.set(group.key, bar);
	}

	return [...bars.values()].toSorted((first, second) => second.cents - first.cents);
};

// A paid claim shows here by itself as a cost. An open or approved claim shows in the list too, so "Geld" sees what is
// coming, but it counts in no total: a claim becomes a cost only when it is paid.
const CostsOfYear = ({
	events,
	onSelectCost,
}: CostsOfYearProps) => {
	const thisYear = new Date().getFullYear();
	// The year chosen in the switch. Everything under it shows the year that has loaded, which lags while the next one
	// loads.
	const [year, setYear] = useState(thisYear);
	const costsOfYear = useQuery(costsOfYearQuery(year));
	const [group, setGroup] = useState<CostGroupFilter>('all');
	const [query, setQuery] = useState('');
	const loaded = costsOfYear.data;

	// Nothing while the first year loads.
	if (!loaded && !costsOfYear.isError) {
		return null;
	}

	const costs = loaded?.costs ?? [];
	const people = loaded?.people ?? new Map<number, MoneyPerson>();
	const bars = buildCostBars(costs, events);
	const largestBar = bars[0]?.cents ?? 0;
	let paidCents = 0;

	for (const cost of costs) {
		paidCents += cost.amount_cents;
	}

	const resultCents = (loaded?.receivedCents ?? 0) - paidCents;
	const search = query.trim().toLowerCase();
	// A cost or claim is in the list when it is in the chosen group and matches the search.
	const isShown = (eventId: number | null, description: string): boolean => {
		const isInGroup = group === 'all' || getCostGroup(eventId, events).key === group;

		return isInGroup && description.toLowerCase().includes(search);
	};
	const costRows = costs
		.filter((cost) => isShown(cost.event_id, cost.description))
		.map((cost) => toCostRow(cost, events, people, true, () => onSelectCost(cost)));
	const claimRows = (loaded?.pendingClaims ?? [])
		.filter((claim) => isShown(claim.event_id, claim.description))
		.map((claim) => toClaimRow(claim, events, people, true));
	// Newest first; on the same day the costs come before the claims still on their way.
	const rows = [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());
	const loadedYear = loaded?.year ?? year;
	const lastDay = loadedYear === thisYear ? 'tot vandaag' : 'tot 31 december';

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
			>
				<Card
					variant="outline"
					title={`Kosten ${loadedYear}`}
				>
					<div className="money-filters">
						<SegmentedControl
							items={[thisYear, thisYear - 1].map((option) => ({
								value: String(option),
								label: String(option),
							}))}
							value={String(year)}
							ariaLabel="Jaar"
							onValueChange={(option) => setYear(Number(option))}
						/>
					</div>
					{!loaded && (
						<InlineError
							text="De kosten zijn niet geladen."
							onRetry={() => costsOfYear.refetch()}
						/>
					)}
					{loaded && (
						<p className="costs-total">
							<Title
								value={formatEuros(paidCents)}
								size={1}
								element="span"
							/>
							<span className="costs-total-note body is-small">{`${costs.length} ${costs.length === 1 ? 'kost' : 'kosten'} · 1 januari ${lastDay}`}</span>
						</p>
					)}
					{bars.length > 0 && (
						<ul className="costs-bars">
							{bars.map((bar) => (
								<li key={bar.key}>
									<Interactive
										url={bar.url}
										onClick={bar.url ? undefined : () => setGroup(bar.key)}
									>
										<span className="costs-bars-label body is-small">{bar.label}</span>
										<Progress
											value={bar.cents}
											max={largestBar}
											ariaLabel={bar.label}
										/>
										<span className="costs-bars-amount body is-small">{formatEuros(bar.cents)}</span>
									</Interactive>
								</li>
							))}
						</ul>
					)}
				</Card>
			</Column>
			{loaded && (
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
					className="is-hidden"
				>
					<Card
						variant="outline"
						title="Dit jaar"
					>
						<dl className="money-facts">
							<div className="money-facts-row">
								<dt className="money-facts-label">Kosten</dt>
								<dd className="money-facts-value">{formatEuros(paidCents)}</dd>
							</div>
							<div className="money-facts-row">
								<dt className="money-facts-label">Inkomsten</dt>
								<dd className="money-facts-value">{formatEuros(loaded.receivedCents)}</dd>
							</div>
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">Resultaat</dt>
								<dd className={classNames('money-facts-value', resultCents >= 0 ? 'is-positive' : 'is-negative')}>
									{formatSignedEuros(resultCents)}
								</dd>
							</div>
							<div className="money-facts-row">
								<dt className="money-facts-label">Declaraties te betalen</dt>
								<dd className="money-facts-value">{formatEuros(loaded.claimsToPayCents)}</dd>
							</div>
						</dl>
						<Button
							variant="outline"
							value="Jaaroverzicht"
							url={YEAR_OVERVIEW_URL}
							isWide
						/>
					</Card>
				</Column>
			)}
			{loaded && (
				<Column span={{ default: 12 }}>
					<Card
						variant="outline"
						title="Alle kosten"
					>
						<div className="money-filters">
							<SegmentedControl<CostGroupFilter>
								items={[
									{
										value: 'all',
										label: 'Alles',
									},
									...bars.map((bar) => ({
										value: bar.key,
										label: bar.label,
									})),
								]}
								value={group}
								ariaLabel="Waarvoor"
								onValueChange={setGroup}
							/>
							<TextInput
								type="search"
								size="small"
								icon="search"
								placeholder="Zoek een kost"
								aria-label="Zoek een kost"
								value={query}
								onChange={(change) => setQuery(change.target.value)}
							/>
						</div>
						{rows.length > 0 && (
							<MoneyList
								key={`${loadedYear}-${group}-${search}`}
								items={rows}
								pageSize={PAGE_SIZE}
							/>
						)}
						{rows.length === 0 && (
							<EmptyState
								icon="euro"
								text={costs.length === 0 && loaded.pendingClaims.length === 0 ? `Nog geen kosten in ${loadedYear}.` : 'Geen kosten die hierbij passen.'}
							/>
						)}
					</Card>
				</Column>
			)}
		</Columns>
	);
};

export default CostsOfYear;
