// AuditLogTable is the steps of the audit log as a table: when, who did it and what, and the module of each step when
// the steps carry one. Without steps it says that the log is empty, or that the search found nothing.

import { formatWhen } from '@/lib/formatDates';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';

// One step of the audit log.
export type AuditLogItem = {
	// A key that stays the same for this step.
	id: number;
	// When it happened, as stored; the table writes it as "Vandaag 09:07" or "5 mrt".
	createdAt: string;
	// Who did it: "Name Surname (@name_surname)", "Amelia" or "Database".
	who: string;
	// Their photo. Defaults to none: Amelia shows.
	whoAvatarUrl?: string;
	// What was done, as a short sentence: "Rode warn voor Name Surname · ticket-0418".
	what: string;
	// The module it belongs to, on a tag in the column "Module": "Leden". Defaults to none; when no step has one, the
	// column is left out.
	module?: string;
};

export type AuditLogTableProps = {
	// The steps, newest first.
	items: AuditLogItem[];
	// What was typed in the search box, for the text when no step matches. Empty when nothing was searched.
	search: string;
};

const AuditLogTable = ({
	items,
	search,
}: AuditLogTableProps) => {
	if (items.length === 0) {
		const searched = search.trim();

		return (
			<EmptyState
				amelia="peeking"
				text={searched ? `Niets gevonden voor "${searched}".` : 'Nog geen stappen in het logboek.'}
			/>
		);
	}

	const hasModules = items.some((item) => item.module);

	return (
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
			items={items.map((item): DataTableItem => ({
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
	);
};

export default AuditLogTable;
