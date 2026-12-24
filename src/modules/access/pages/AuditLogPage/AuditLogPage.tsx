'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { getModuleLabel } from '@/lib/dashboardModules';
import type { ModuleKey } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import AuditLogTable from '@/modules/access/components/AuditLogTable/AuditLogTable';
import { auditLogQuery } from '@/modules/access/data/auditLog';

type AuditLogFilter = 'all' | ModuleKey;

// The modules whose steps the log describes, in the order of the filters.
const FILTER_MODULES: ModuleKey[] = ['manage', 'members', 'money', 'events', 'content'];

const FILTERS: { value: AuditLogFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	...FILTER_MODULES.map((key) => ({
		value: key,
		label: getModuleLabel(key),
	})),
];

/**
 * AuditLogPage is "Beheer › Logboek", at /dashboard/beheer/logboek/: every step the audit log holds, from every module,
 * with who did it, when and in which module. The database writes the log itself (triggers) and nobody can change it;
 * RLS shows the whole log to anyone with access to Beheer.
 */
const AuditLogPage = () => {
	const log = useQuery(auditLogQuery());
	const [filter, setFilter] = useState<AuditLogFilter>('all');
	const [search, setSearch] = useState('');

	return (
		<DashboardPage
			query={log}
			failedText="Het logboek is niet geladen."
		>
			{(rows) => {
				const visibleRows = rows.filter((row) => (filter === 'all' || row.moduleKey === filter)
					&& matchesSearch([row.who, row.what], search));

				return (
					<>
						<FilterBar
							filters={{
								items: FILTERS,
								value: filter,
								ariaLabel: 'Welke module',
								onValueChange: setFilter,
							}}
							search={{
								value: search,
								placeholder: 'Zoek in het logboek',
								ariaLabel: 'Zoek in het logboek',
								onValueChange: setSearch,
							}}
						/>

						<AuditLogTable
							items={visibleRows}
							search={search}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default AuditLogPage;
