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

import { auditLogQuery } from './_data/loadAuditLog';
import type { AuditLogGroup } from './_data/loadAuditLog';

import './audit-log.scss';

// "Beheer › Logboek", at /dashboard/beheer/logboek/: every step the audit log holds, from every module, with who did
// it, when and in which module. The database writes the log itself (triggers) and nobody can change it; RLS shows the
// whole log to anyone with access to Beheer.

type AuditLogFilter = 'all' | AuditLogGroup;

const FILTERS: { value: AuditLogFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'manage',
		label: 'Beheer',
	},
	{
		value: 'members',
		label: 'Leden',
	},
	{
		value: 'money',
		label: 'Geld',
	},
	{
		value: 'events',
		label: 'Evenementen',
	},
	{
		value: 'content',
		label: 'Inhoud',
	},
];

// The name on each group's tag in the column "Module".
const GROUP_LABELS: Record<AuditLogGroup, string> = {
	manage: 'Beheer',
	members: 'Leden',
	money: 'Geld',
	events: 'Evenementen',
	content: 'Inhoud',
	other: 'Overig',
};

const AuditLogPage = () => {
	const log = useQuery(auditLogQuery());
	const [filter, setFilter] = useState<AuditLogFilter>('all');
	const [query, setQuery] = useState('');

	return (
		<div className="audit-log">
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
							<div className="audit-log-filters">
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
									ariaLabel="Welke module"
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
										{
											heading: 'Module',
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
											{
												kind: 'tag',
												value: GROUP_LABELS[row.group],
											},
										],
									}))}
								/>
							)}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default AuditLogPage;
