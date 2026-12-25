'use client';

import { useQuery } from '@tanstack/react-query';

import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import AuditLogTable from '@/modules/access/components/AuditLogTable/AuditLogTable';
import type { MemberLogFilter } from '@/modules/members/data/log';
import { logQuery } from '@/modules/members/data/log';

const FILTERS: { value: MemberLogFilter; label: string }[] = [
	{
		value: 'warns',
		label: 'Warns',
	},
	{
		value: 'bans',
		label: 'Bans',
	},
	{
		value: 'links',
		label: 'Koppelingen',
	},
];

/**
 * MemberLogPage is "Leden › Logboek", at /dashboard/leden/logboek/: every moderation step (warns, bans, notes, links)
 * with who did it and when.
 */
const MemberLogPage = () => {
	const log = useQuery(logQuery());

	return (
		<DashboardPage
			query={log}
			failedText="Het logboek is niet geladen."
		>
			{(rows) => (
				<AuditLogTable
					items={rows}
					filters={{
						items: FILTERS,
						ariaLabel: 'Welke stappen',
					}}
				/>
			)}
		</DashboardPage>
	);
};

export default MemberLogPage;
