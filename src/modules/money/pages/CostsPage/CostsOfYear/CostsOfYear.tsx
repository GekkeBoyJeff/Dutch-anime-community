import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatEuros, formatSignedEuros } from '@/lib/formatEuros';
import { matchesSearch } from '@/lib/matchesSearch';
import { buildEventMoneyUrl, YEAR_OVERVIEW_URL } from '@/lib/urls/buildMoneyUrls';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FactList from '@/materials/components/FactList/FactList';
import InlineError from '@/materials/components/InlineError/InlineError';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import MoneyList from '@/modules/money/components/MoneyList/MoneyList';
import { toCostAndClaimRows } from '@/modules/money/data/costs';
import type { CostRow } from '@/modules/money/data/costs';
import { costsOfYearQuery } from '@/modules/money/data/costsOfYear';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import type { CostGroupKey, CostPayerFilter } from '@/modules/money/lib/describeCost';
import { COST_PAYER_FILTERS, getCostGroup, isPaidBy } from '@/modules/money/lib/describeCost';

export type CostsOfYearProps = {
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
	// The group's name: the con, "Meetups" or "Algemeen".
	label: string;
	// What the group cost this year.
	cents: number;
	// Where the bar leads: the con's own costs. Without it, the bar filters the list below.
	url?: string;
};

// The list shows this many costs, and "Meer laden" this many more.
const PAGE_SIZE = 20;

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
			url: event?.kind === 'con' ? buildEventMoneyUrl(event.id) : undefined,
		};

		bar.cents += cost.amount_cents;
		bars.set(group.key, bar);
	}

	return [...bars.values()].toSorted((first, second) => second.cents - first.cents);
};

/**
 * CostsOfYear is one year on "Geld › Kosten": the year switch with the year's total and its bars per con, "Meetups" and
 * "Algemeen", the year in four numbers beside it, then every cost in a list, chosen by group, by who paid and by a
 * search. It loads the year itself, so a year that fails to load keeps the switch on screen, with a retry under it. The
 * switch sits in the year's own card.
 *
 * A paid claim shows here by itself as a cost. An open or approved claim shows in the list too, so "Geld" sees what is
 * coming, but it counts in no total: a claim becomes a cost only when it is paid.
 */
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
	const [payer, setPayer] = useState<CostPayerFilter>('all');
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

	// A cost or claim is in the list when it is in the chosen group, was paid by the chosen payer and matches the search.
	const isShown = (eventId: number | null, isClaim: boolean, description: string): boolean => {
		const isInGroup = group === 'all' || getCostGroup(eventId, events).key === group;

		return isInGroup && isPaidBy(isClaim, payer) && matchesSearch([description], query);
	};
	const rows = toCostAndClaimRows(
		costs.filter((cost) => isShown(cost.event_id, cost.expense_claim_id !== null, cost.description)),
		(loaded?.pendingClaims ?? []).filter((claim) => isShown(claim.event_id, true, claim.description)),
		events,
		people,
		true,
		onSelectCost,
	);
	const loadedYear = loaded?.year ?? year;
	const lastDay = loadedYear === thisYear ? 'tot vandaag' : 'tot 31 december';
	// What came in minus what the costs add up to, for "Dit jaar", which shows once the year has loaded.
	const resultCents = (loaded?.receivedCents ?? 0) - paidCents;
	// A new key starts the list over: another year, group, payer or search.
	const listKey = `${loadedYear}-${group}-${payer}-${query.trim().toLowerCase()}`;

	return (
		<Columns className="costs-of-year">
			<Column span={{ desktop: 8 }}>
				<Card
					variant="outline"
					title={`Kosten ${loadedYear}`}
				>
					<FilterBar
						filters={{
							items: [thisYear, thisYear - 1].map((option) => ({
								value: String(option),
								label: String(option),
							})),
							value: String(year),
							ariaLabel: 'Jaar',
							onValueChange: (option) => setYear(Number(option)),
						}}
					/>
					{!loaded && (
						<InlineError
							text="De kosten zijn niet geladen."
							onRetry={() => costsOfYear.refetch()}
						/>
					)}
					{loaded && (
						<p className="costs-of-year-total">
							<Title
								value={formatEuros(paidCents)}
								size={1}
								element="span"
							/>
							<span className="costs-of-year-total-note body is-small">{`${costs.length} ${costs.length === 1 ? 'kost' : 'kosten'} · 1 januari ${lastDay}`}</span>
						</p>
					)}
					{bars.length > 0 && (
						<ul className="costs-of-year-bars">
							{bars.map((bar) => (
								<li key={bar.key}>
									<Interactive
										url={bar.url}
										onClick={bar.url ? undefined : () => setGroup(bar.key)}
									>
										<span className="costs-of-year-bars-label body is-small">{bar.label}</span>
										<Progress
											value={bar.cents}
											max={largestBar}
											ariaLabel={bar.label}
										/>
										<span className="costs-of-year-bars-amount body is-small">{formatEuros(bar.cents)}</span>
									</Interactive>
								</li>
							))}
						</ul>
					)}
				</Card>
			</Column>
			{loaded && (
				<Column
					span={{ desktop: 4 }}
					className="is-hidden"
				>
					<Card
						variant="outline"
						title="Dit jaar"
					>
						<FactList
							variant="end-value"
							items={[
								{
									label: 'Kosten',
									value: formatEuros(paidCents),
								},
								{
									label: 'Inkomsten',
									value: formatEuros(loaded.receivedCents),
								},
								{
									label: 'Resultaat',
									value: formatSignedEuros(resultCents),
									isTotal: true,
									tone: resultCents >= 0 ? 'positive' : 'negative',
								},
								{
									label: 'Declaraties te betalen',
									value: formatEuros(loaded.claimsToPayCents),
								},
							]}
						/>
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
				<Column>
					<Card
						variant="outline"
						title="Alle kosten"
					>
						<FilterBar
							filters={{
								items: [
									{
										value: 'all',
										label: 'Alles',
									},
									...bars.map((bar) => ({
										value: bar.key,
										label: bar.label,
									})),
								],
								value: group,
								ariaLabel: 'Waarvoor',
								onValueChange: setGroup,
							}}
							secondFilters={{
								items: COST_PAYER_FILTERS,
								value: payer,
								ariaLabel: 'Wie betaalde',
								onValueChange: setPayer,
							}}
							search={{
								value: query,
								placeholder: 'Zoek een kost',
								ariaLabel: 'Zoek een kost',
								onValueChange: setQuery,
							}}
						/>
						{rows.length > 0 && (
							<MoneyList
								key={listKey}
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
