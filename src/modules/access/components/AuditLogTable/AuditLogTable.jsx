import { useState } from 'react';

import { formatWhen } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { AuditLogItem } from '@/modules/access/data/auditLog';
import type { SegmentedControlItem } from '@/types/shapes';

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
