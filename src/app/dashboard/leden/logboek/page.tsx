'use client';

// 'use client' makes this page also run in the browser: it loads the log there, with the signed-in member's session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatWhen } from '@/lib/formatDates';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { logQuery } from './_data/loadLog';
import type { MemberLogFilter } from './_data/loadLog';

import '../members.scss';

// "Leden › Logboek", at /dashboard/leden/logboek/: every moderation step (warns, bans, notes, links) with who
// did it and when. The rows come from the audit log, which the database writes itself and nobody can change; RLS gives
// Leden only these steps ("Beheer › Logboek" has the rest).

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

const LogPage = () => {
	const log = useQuery(logQuery());
	const [filter, setFilter] = useState<MemberLogFilter>('all');
	const [query, setQuery] = useState('');

	return (
		<DashboardPage
			query={log}
			failedText="Het logboek is niet geladen."
		>
			{(rows) => {
				const search = query.trim().toLowerCase();
				const visibleRows = rows.filter((row) => (filter === 'all' || row.group === filter)
					&& (!search || `${row.who} ${row.what}`.toLowerCase().includes(search)));

				return (
					<>
						<div className="members-filters">
							<TextInput
								type="search"
								size="small"
								icon="search"
								placeholder="Zoek in het logboek"
								aria-label="Zoek in het logboek"
								value={query}
								onChange={(change) => setQuery(change.target.value)}
							/>
							<SegmentedControl
								items={FILTERS}
								value={filter}
								ariaLabel="Welke stappen"
								onValueChange={setFilter}
							/>
						</div>

						{visibleRows.length === 0 && (
							<EmptyState
								amelia="peeking"
								text={search ? `Niets gevonden voor "${query.trim()}".` : 'Nog geen stappen in het logboek.'}
							/>
						)}

						{visibleRows.length > 0 && (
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
								]}
								items={visibleRows.map((row): DataTableItem => ({
									id: row.id,
									cells: [
										{
											kind: 'text',
											value: formatWhen(row.createdAt, 'dayTime'),
										},
										{
											kind: 'person',
											name: row.who,
											avatar: {
												src: row.whoAvatarUrl,
											},
										},
										{
											kind: 'text',
											value: row.what,
										},
									],
								}))}
							/>
						)}
					</>
				);
			}}
		</DashboardPage>
	);
};

export default LogPage;
