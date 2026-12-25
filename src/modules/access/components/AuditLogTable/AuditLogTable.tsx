import { useState } from 'react';

import { formatWhen } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { SegmentedControlItem } from '@/materials/forms/SegmentedControl/SegmentedControl';

// One step of the audit log.
export type AuditLogItem = {
	// A key that stays the same for this step.
	id: number;
	// When it happened, as stored; the table writes it as "Vandaag 9:07" or "5 mrt, 14:20".
	createdAt: string;
	// Who did it: "Name Surname (@name_surname)", "Amelia" or "Database".
	who: string;
	// Their photo. Defaults to none: Amelia shows.
	whoAvatarUrl?: string;
	// What was done, as a short sentence: "Rode warn voor Name Surname".
	what: string;
	// The module it belongs to, on a tag in the column "Module": "Leden". Defaults to none; when no step has one, the
	// column is left out.
	module?: string;
	// The value of the filter it shows under besides "Alles", one of the table's filters. Defaults to none: it shows
	// only under "Alles".
	filter?: string;
};

export type AuditLogTableProps = {
	// The steps, newest first.
	items: AuditLogItem[];
	// The filters above the steps besides "Alles", each with the value of AuditLogItem.filter it shows, and the name a
	// screen reader reads for them ("Welke stappen").
	filters: {
		items: SegmentedControlItem<string>[];
		ariaLabel: string;
	};
};

/**
 * AuditLogTable is the steps of the audit log as a table under its filters and search: when, who did it and what, and
 * the module of each step when the steps carry one. Without steps to show it says that the log is empty, or that the
 * search found nothing.
 */
const AuditLogTable = ({
	items,
	filters,
}: AuditLogTableProps) => {
	const [filter, setFilter] = useState('all');
	const [search, setSearch] = useState('');
	const visibleItems = items.filter((item) => (filter === 'all' || item.filter === filter)
		&& matchesSearch([item.who, item.what], search));
	const searched = search.trim();
	const hasModules = visibleItems.some((item) => item.module);

	return (
		<>
			<FilterBar
				filters={{
					items: [{ value: 'all', label: 'Alles' }, ...filters.items],
					value: filter,
					ariaLabel: filters.ariaLabel,
					onValueChange: setFilter,
				}}
				search={{
					value: search,
					placeholder: 'Zoek in het logboek',
					ariaLabel: 'Zoek in het logboek',
					onValueChange: setSearch,
				}}
			/>

			{visibleItems.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={searched ? `Niets gevonden voor "${searched}".` : 'Nog geen stappen in het logboek.'}
				/>
			)}

			{visibleItems.length > 0 && (
				<DataTable
					columns={[
						{
							heading: 'Wanneer',
							isNowrap: true,
						},
						{
							heading: 'Wie',
						},
						{
							heading: 'Wat',
						},
						...(hasModules ? [{ heading: 'Module' }] : []),
					]}
					items={visibleItems.map((item): DataTableItem => ({
						id: item.id,
						cells: [
							{
								kind: 'text',
								value: formatWhen(item.createdAt, 'dayTime'),
							},
							{
								kind: 'person',
								name: item.who,
								avatar: {
									src: item.whoAvatarUrl,
								},
							},
							{
								kind: 'text',
								value: item.what,
							},
							// DataTable draws one cell per column, so this one shows only when the column "Module" is there.
							item.module
								? {
									kind: 'tag',
									value: item.module,
								}
								: undefined,
						],
					}))}
				/>
			)}
		</>
	);
};

export default AuditLogTable;
