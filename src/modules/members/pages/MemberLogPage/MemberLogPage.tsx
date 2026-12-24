'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { matchesSearch } from '@/lib/matchesSearch';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import AuditLogTable from '@/modules/access/components/AuditLogTable/AuditLogTable';
import type { MemberLogFilter } from '@/modules/members/data/log';
import { logQuery } from '@/modules/members/data/log';

const FILTERS: { value: MemberLogFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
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
	const [filter, setFilter] = useState<MemberLogFilter>('all');
	const [search, setSearch] = useState('');

	return (
		<DashboardPage
			query={log}
			failedText="Het logboek is niet geladen."
		>
			{(rows) => {
				const visibleRows = rows.filter((row) => (filter === 'all' || row.filter === filter)
					&& matchesSearch([row.who, row.what], search));

				return (
					<>
						<FilterBar
							filters={{
								items: FILTERS,
								value: filter,
								ariaLabel: 'Welke stappen',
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

export default MemberLogPage;
