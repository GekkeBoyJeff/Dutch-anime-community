'use client';

import { useQuery } from '@tanstack/react-query';

import { getModuleLabel } from '@/lib/dashboardModules';
import type { ModuleKey } from '@/lib/dashboardModules';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import AuditLogTable from '@/modules/access/components/AuditLogTable/AuditLogTable';
import { auditLogQuery } from '@/modules/access/data/auditLog';

// The modules whose steps the log describes, in the order of the filters.
const FILTER_MODULES: ModuleKey[] = ['manage', 'members', 'money', 'events', 'content'];

/**
 * AuditLogPage is "Beheer › Logboek", at /dashboard/beheer/logboek/: every step the audit log holds, from every module,
 * with who did it, when and in which module. The database writes the log itself (triggers) and nobody can change it;
 * RLS shows the whole log to anyone with access to Beheer.
 */
const AuditLogPage = () => {
	const log = useQuery(auditLogQuery());

	return (
		<DashboardPage
			query={log}
			failedText="Het logboek is niet geladen."
		>
			{(rows) => (
				<AuditLogTable
					items={rows}
					filters={{
						items: FILTER_MODULES.map((key) => ({
							value: key,
							label: getModuleLabel(key),
						})),
						ariaLabel: 'Welke module',
					}}
				/>
			)}
		</DashboardPage>
	);
};

export default AuditLogPage;
