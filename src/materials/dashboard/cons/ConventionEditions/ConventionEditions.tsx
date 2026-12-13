// ConventionEditions is the tab "Edities" of a convention: its editions as a table, without a line around it, of what
// the system counts of each (the stand, the staff, the members scanned there and the costs), with their average on top,
// sorting by every column, ten per page and a filter per group of editions ("Zomer", "Winter"), the group of the newest
// edition first. Whoever may change Cons and Evenementen links cons that are already under Evenementen to it here.

import { useState } from 'react';

import type { ConventionEdition, LoadedConvention } from '@/data/cons/conventions';
import { loadUnlinkedConEditions, useLinkConEditions } from '@/data/cons/editions';
import type { EditionNumbers } from '@/data/cons/editions';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatDaysWithMonth } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { notify } from '@/lib/notify';
import Stack from '@/materials/basics/Stack/Stack';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import LinkConEditionsDialog from '@/materials/dashboard/cons/LinkConEditionsDialog/LinkConEditionsDialog';
import type { UnlinkedConEdition } from '@/materials/dashboard/cons/LinkConEditionsDialog/LinkConEditionsDialog';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableColumn, DataTableItem, DataTableSort } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';

export type ConventionEditionsProps = {
	// The convention with its editions and what the system counts of each, as its page loaded it.
	convention: LoadedConvention;
};

// How many editions one page of the table holds.
const PAGE_SIZE = 10;

// The filter that shows every edition.
const ALL_EDITIONS = 'all';

// The rows as the tab opens: the newest edition first.
const NEWEST_FIRST: DataTableSort = {
	column: 0,
	direction: 'descending',
};

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

// The members scanned at an edition once it is over; none before that, because its scans are not final yet (its row
// says "Komt eraan").
const getScannedMembers = (edition: ConventionEdition): number | undefined => (
	edition.isPast ? edition.numbers?.scannedMembers : undefined
);

// A column of the table with what it sorts by.
type EditionColumn = DataTableColumn & {
	// The value of an edition the column sorts by; none ("—", "Komt eraan") sorts last either way.
	getSortValue: (edition: ConventionEdition) => number | string | undefined;
};

// The columns: the edition (sorted by its start), its stand, its staff, the members scanned there and its costs. Below
// the tablet width the numbers stand under the edition's name instead.
const EDITION_COLUMNS: EditionColumn[] = [
	{
		heading: 'Editie',
		getSortValue: (edition) => edition.startsAt,
	},
	{
		heading: 'Stand',
		isDetail: true,
		getSortValue: (edition) => edition.stand,
	},
	{
		heading: 'Staff',
		isDetail: true,
		getSortValue: (edition) => edition.numbers?.staffCount,
	},
	{
		heading: 'Gescande leden',
		isDetail: true,
		getSortValue: getScannedMembers,
	},
	{
		heading: 'Kosten',
		isDetail: true,
		isNowrap: true,
		getSortValue: (edition) => edition.numbers?.costsCents,
	},
];

// The group of an edition: its name without the year, "Zomer" for "Zomer 2027"; empty for an edition named only by its
// year.
const getEditionGroup = (edition: ConventionEdition): string => edition.name.replace(/\s*\d{4}$/, '');

// "1 editie", "8 edities".
const formatEditionCount = (count: number): string => (count === 1 ? '1 editie' : `${count} edities`);

// The editions in the order of the sort.
const sortEditions = (editions: ConventionEdition[], sort: DataTableSort): ConventionEdition[] => {
	const column = EDITION_COLUMNS[sort.column];
	const direction = sort.direction === 'ascending' ? 1 : -1;

	if (!column) {
		return editions;
	}

	return editions.toSorted((first, second) => {
		const firstValue = column.getSortValue(first);
		const secondValue = column.getSortValue(second);

		if (firstValue === undefined || secondValue === undefined) {
			return Number(firstValue === undefined) - Number(secondValue === undefined);
		}

		if (firstValue === secondValue) {
			return 0;
		}

		return firstValue < secondValue ? -direction : direction;
	});
};

// A count as the table writes it ("1.204"), or none.
const formatCount = (count: number | undefined): string | undefined => (count === undefined ? undefined : COUNT_FORMAT.format(count));

// A value in its column or, when there is none, "—" in the quiet colour.
const buildValueCell = (value: string | undefined) => {
	if (value === undefined) {
		return {
			kind: 'text' as const,
			value: '—',
			tone: 'quiet' as const,
		};
	}

	return {
		kind: 'text' as const,
		value,
	};
};

// What an edition that is still to come says where its scanned members will stand.
const UPCOMING = 'Komt eraan';

// The cell of the members scanned at an edition: their number once it is over, a tag "Komt eraan" while it is still to
// come.
const buildScannedCell = (edition: ConventionEdition, scanned: string | undefined) => {
	if (!edition.isPast) {
		return {
			kind: 'tag' as const,
			value: UPCOMING,
			tone: 'purple' as const,
		};
	}

	return buildValueCell(scanned);
};

// The row of an edition: its name and days as the link to it under Evenementen, then its stand, staff, scanned members
// ("Komt eraan" while it is still to come) and costs; on a phone the numbers stand under the name instead.
const buildEditionRow = (edition: ConventionEdition): DataTableItem => {
	const days = formatDaysWithMonth(edition.startsAt, edition.endsAt, 'shortWithYear');
	const staff = formatCount(edition.numbers?.staffCount);
	const scanned = formatCount(getScannedMembers(edition));
	const scannedFact = edition.isPast ? scanned && `${scanned} gescand` : UPCOMING;
	const costsCents = edition.numbers?.costsCents;
	const costs = costsCents === undefined ? undefined : formatEuros(costsCents);

	return {
		id: edition.eventId,
		cells: [
			{
				kind: 'title',
				value: edition.name,
				url: buildEventPageUrl(edition.eventId),
				sub: days,
				summary: [days, staff && `${staff} staff`, scannedFact, costs].filter(Boolean).join(' · '),
			},
			buildValueCell(edition.stand),
			buildValueCell(staff),
			buildScannedCell(edition, scanned),
			buildValueCell(costs),
		],
	};
};

// The row "Gemiddeld" above the editions: the average of each number over the editions that are over, in whole numbers,
// the costs over those with costs booked. None while no edition is over.
const buildAverageRow = (editions: ConventionEdition[]): DataTableItem | undefined => {
	const countedNumbers = editions.flatMap((edition): EditionNumbers[] => (edition.isPast && edition.numbers ? [edition.numbers] : []));

	if (countedNumbers.length === 0) {
		return undefined;
	}

	let staffTotal = 0;
	let scannedTotal = 0;
	let costsTotal = 0;
	let costedCount = 0;

	for (const numbers of countedNumbers) {
		staffTotal += numbers.staffCount;
		scannedTotal += numbers.scannedMembers;

		if (numbers.costsCents !== undefined) {
			costsTotal += numbers.costsCents;
			costedCount += 1;
		}
	}

	const editionCount = formatEditionCount(countedNumbers.length);
	const staff = COUNT_FORMAT.format(Math.round(staffTotal / countedNumbers.length));
	const scanned = COUNT_FORMAT.format(Math.round(scannedTotal / countedNumbers.length));
	// In whole euros, as an average is rounded.
	const costs = costedCount > 0 ? formatEuros(Math.round(costsTotal / costedCount / 100) * 100) : undefined;

	return {
		id: 'average',
		cells: [
			{
				kind: 'title',
				value: 'Gemiddeld',
				sub: editionCount,
				summary: [editionCount, `${staff} staff`, `${scanned} gescand`, costs].filter(Boolean).join(' · '),
			},
			undefined,
			buildValueCell(staff),
			buildValueCell(scanned),
			buildValueCell(costs),
		],
	};
};

const ConventionEditions = ({ convention }: ConventionEditionsProps) => {
	const { modules } = useDashboard();
	const link = useLinkConEditions();
	const [group, setGroup] = useState(ALL_EDITIONS);
	const [sort, setSort] = useState(NEWEST_FIRST);
	const [page, setPage] = useState(1);
	// The cons "Bestaande con koppelen" offers; the dialog is open while they are here.
	const [unlinked, setUnlinked] = useState<UnlinkedConEdition[]>();
	const { editions } = convention;
	// Linking changes the con under Evenementen, so it needs both.
	const canLink = hasEditAccess(modules, 'cons') && hasEditAccess(modules, 'events');
	// The groups in the order of their newest edition: "Zomer" before "Winter" when the newest edition is in summer.
	const newestGroups = editions.toReversed().map(getEditionGroup);
	const groups = [...new Set(newestGroups)].filter(Boolean);
	const visibleEditions = group === ALL_EDITIONS ? editions : editions.filter((edition) => getEditionGroup(edition) === group);
	const sortedEditions = sortEditions(visibleEditions, sort);

	const handleLinkOpen = async () => {
		try {
			setUnlinked(await loadUnlinkedConEditions());
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen welke cons je kunt koppelen. Probeer het opnieuw.',
			});
		}
	};

	const handleLink = (eventIds: number[]) => link.mutate({
		conventionId: convention.convention.id,
		eventIds,
	}, {
		onSuccess: () => setUnlinked(undefined),
	});

	const handleGroupChange = (value: string) => {
		setGroup(value);
		setPage(1);
	};

	const handleSortChange = (value: DataTableSort) => {
		setSort(value);
		setPage(1);
	};

	const linkAction = canLink
		? {
			value: 'Bestaande con koppelen',
			variant: 'outline' as const,
			icon: 'link' as const,
			onClick: handleLinkOpen,
		}
		: undefined;

	return (
		<>
			{editions.length === 0 && (
				<EmptyState
					icon="calendar"
					title="Nog geen edities"
					text="Koppel een con die al onder Evenementen staat, of maak een nieuwe editie."
					action={linkAction}
				/>
			)}
			{editions.length > 0 && (
				<Stack className="convention-editions">
					<FilterBar
						filters={groups.length > 1
							? {
								ariaLabel: 'Welke edities',
								value: group,
								onValueChange: handleGroupChange,
								items: [
									{
										value: ALL_EDITIONS,
										label: 'Alle',
										count: editions.length,
									},
									...groups.map((name) => ({
										value: name,
										label: name,
										count: editions.filter((edition) => getEditionGroup(edition) === name).length,
									})),
								],
							}
							: undefined}
						hint="Klik een kop om te sorteren · gescande leden: één keer per lid per dag"
						action={linkAction}
					/>
					<DataTable
						columns={EDITION_COLUMNS}
						items={sortedEditions.map(buildEditionRow)}
						summaryRow={buildAverageRow(visibleEditions)}
						sort={sort}
						onSortChange={handleSortChange}
						pages={{
							page,
							pageSize: PAGE_SIZE,
							itemName: 'edities',
							onPageChange: setPage,
						}}
						trailingIcon="chevron-right"
					/>
				</Stack>
			)}

			{unlinked && (
				<LinkConEditionsDialog
					conventionName={convention.convention.name}
					items={unlinked}
					isPending={link.isPending}
					onClose={() => setUnlinked(undefined)}
					onConfirm={handleLink}
				/>
			)}
		</>
	);
};

export default ConventionEditions;
