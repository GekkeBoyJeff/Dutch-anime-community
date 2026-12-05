'use client';

// 'use client' makes this page also run in the browser: it loads the log there, with the signed-in member's session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { MODULES, RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, Rank } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatWhen';
import { getDetailText } from '@/lib/getDetailText';
import { getSupabase } from '@/lib/supabase';
import Avatar, { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Tag from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { InternalRole } from '../internalRoles';
import { ACCESS_LABELS, getRoleLabel } from '../internalRoles';

import '../beheer.scss';

// "Beheer › Logboek", at /dashboard/beheer/logboek/: every step the audit log holds, from every module, with who did
// it, when and in which module. The database writes the log itself (triggers) and nobody can change it; RLS shows the
// whole log to anyone with access to Beheer.

// The module a step belongs to, which is also its filter.
type AdminLogGroup = 'manage' | 'members' | 'money' | 'events' | 'content' | 'other';

type AdminLogFilter = 'all' | AdminLogGroup;

type AdminLogRow = {
	id: number;
	createdAt: string;
	who: string;
	whoAvatarUrl?: string;
	what: string;
	group: AdminLogGroup;
};

type AdminLogPerson = {
	name: string;
	avatarUrl?: string;
};

const FILTERS: { value: AdminLogFilter; label: string }[] = [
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
const GROUP_LABELS: Record<AdminLogGroup, string> = {
	manage: 'Beheer',
	members: 'Leden',
	money: 'Geld',
	events: 'Evenementen',
	content: 'Inhoud',
	other: 'Overig',
};

// The newest steps the page loads; the search and filters work on these.
const LOG_LIMIT = 300;

// An unban comes from Amelia, after the unban server, so she is the one who did it. Any other step without a member
// was done in the database itself, such as a migration.
const AMELIA: AdminLogPerson = {
	name: 'Amelia',
	avatarUrl: AMELIA_PHOTO,
};

const DATABASE: AdminLogPerson = { name: 'Database' };

// "€ 12,50", as Geld writes amounts.
const EUROS = new Intl.NumberFormat('nl-NL', {
	style: 'currency',
	currency: 'EUR',
});

// The rank or role and the module of a changed cell: "Yakuza: Geld van Bewerken naar Lezen".
const describeCellChange = (details: unknown): string => {
	const rank = getDetailText(details, 'rank');
	const holder = rank ? RANK_LABELS[rank as Rank] : getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const moduleKey = getDetailText(details, 'module');
	const moduleLabel = MODULES.find((entry) => entry.key === moduleKey)?.label ?? moduleKey;
	const from = ACCESS_LABELS[getDetailText(details, 'from') as Access];
	const to = ACCESS_LABELS[getDetailText(details, 'to') as Access];

	return `${holder}: ${moduleLabel} van ${from} naar ${to}`;
};

// One step as a short Dutch sentence ("Gaf Kiwi de interne rol Redacteur"), and the module it belongs to.
const buildLogSentence = (action: string, subject: string, details: unknown, people: Map<number, AdminLogPerson>): { what: string; group: AdminLogGroup } => {
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const ticket = getDetailText(details, 'ticket');
	const role = getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const other = people.get(Number(getDetailText(details, 'other_member_id')))?.name ?? 'Verwijderd lid';

	switch (action) {
		case 'module_access_changed':
			return {
				what: describeCellChange(details),
				group: 'manage',
			};
		case 'internal_role_granted':
			return {
				what: `Gaf ${subject} de interne rol ${role}`,
				group: 'manage',
			};
		case 'internal_role_revoked':
			return {
				what: `Haalde de interne rol ${role} af bij ${subject}`,
				group: 'manage',
			};
		case 'warn_given':
			return {
				what: [`${colour} warn voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'members',
			};
		case 'warn_revoked':
			return {
				what: `${colour} warn van ${subject} ingetrokken`,
				group: 'members',
			};
		case 'ban_given':
			return {
				what: [`Ban voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'members',
			};
		case 'ban_lifted':
			return {
				what: `Ban van ${subject} opgeheven`,
				group: 'members',
			};
		case 'note_added':
			return {
				what: `Notitie bij ${subject}`,
				group: 'members',
			};
		case 'note_removed':
			return {
				what: `Notitie bij ${subject} verwijderd`,
				group: 'members',
			};
		case 'link_added':
			return {
				what: `Koppeling ${subject} en ${other}`,
				group: 'members',
			};
		case 'link_removed':
			return {
				what: `Koppeling ${subject} en ${other} weggehaald`,
				group: 'members',
			};
		case 'expense_claim_paid':
			return {
				what: `Declaratie van ${subject} uitbetaald · ${EUROS.format(Number(getDetailText(details, 'amount_cents')) / 100)}`,
				group: 'money',
			};
		case 'event_published':
			return {
				what: `Publiceerde ${getDetailText(details, 'name')}`,
				group: 'events',
			};
		case 'post_published':
			return {
				what: `Publiceerde ${getDetailText(details, 'title')}`,
				group: 'content',
			};
		case 'page_version_approved':
			return {
				what: `Keurde ${getDetailText(details, 'title')} goed`,
				group: 'content',
			};
		default:
			return {
				what: action,
				group: 'other',
			};
	}
};

// Loads the newest steps and the names and photos of everyone they mention. Beheer reads every member, so a plain
// select. The filters and the search work on these loaded steps only.
const loadLog = async (): Promise<AdminLogRow[]> => {
	const supabase = getSupabase();
	const { data: steps, error } = await supabase
		.from('audit_log')
		.select('id, created_at, action, actor_member_id, subject_member_id, details')
		.order('created_at', { ascending: false })
		.order('id', { ascending: false })
		.limit(LOG_LIMIT);

	if (error) {
		throw error;
	}

	const ids = new Set<number>();

	for (const step of steps) {
		for (const id of [step.actor_member_id, step.subject_member_id, Number(getDetailText(step.details, 'other_member_id'))]) {
			if (id) {
				ids.add(id);
			}
		}
	}

	const { data: members, error: membersError } = await supabase
		.from('members')
		.select('id, display_name, discord_name, discord_avatar_url')
		.in('id', [...ids]);

	if (membersError) {
		throw membersError;
	}

	const people = new Map<number, AdminLogPerson>(members.map((member) => [member.id, {
		name: member.display_name ?? member.discord_name,
		avatarUrl: member.discord_avatar_url ?? undefined,
	}]));

	return steps.map((step) => {
		const nobody = step.action === 'ban_lifted' ? AMELIA : DATABASE;
		const actor = step.actor_member_id ? people.get(step.actor_member_id) : nobody;
		const subject = (step.subject_member_id && people.get(step.subject_member_id)?.name) || 'Verwijderd lid';

		return {
			id: step.id,
			createdAt: step.created_at,
			who: actor?.name ?? 'Verwijderd lid',
			whoAvatarUrl: actor?.avatarUrl,
			...buildLogSentence(step.action, subject, step.details, people),
		};
	});
};

const AuditLogPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [rows, setRows] = useState<AdminLogRow[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<AdminLogFilter>('all');
	const [query, setQuery] = useState('');

	const showLog = useCallback(() => {
		loadLog()
			.then(setRows)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showLog();
	}, [showLog]);

	const search = query.trim().toLowerCase();
	const visibleRows = (rows ?? []).filter((row) => (filter === 'all' || row.group === filter)
		&& (!search || `${row.who} ${row.what}`.toLowerCase().includes(search)));

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
			/>

			<div className="beheer-filters">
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

			{hasFailed && (
				<InlineError
					text="Het logboek is niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showLog();
					}}
				/>
			)}

			{rows && visibleRows.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={search ? `Niets gevonden voor "${query.trim()}".` : 'Nog geen stappen in het logboek.'}
				/>
			)}

			{visibleRows.length > 0 && (
				<table className="beheer-log">
					<thead>
						<tr>
							<th scope="col">Wanneer</th>
							<th scope="col">Wie</th>
							<th scope="col">Wat</th>
							<th scope="col">Module</th>
						</tr>
					</thead>
					<tbody>
						{visibleRows.map((row) => (
							<tr key={row.id}>
								<td className="beheer-log-when">{formatWhen(row.createdAt)}</td>
								<td className="beheer-log-who">
									<span className="beheer-log-person">
										<Avatar
											src={row.whoAvatarUrl}
											size={32}
										/>
										<span className="beheer-person-name">{row.who}</span>
									</span>
								</td>
								<td className="beheer-log-what">{row.what}</td>
								<td className="beheer-log-module">
									<Tag
										value={GROUP_LABELS[row.group]}
										isPill
									/>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</>
	);
};

export default AuditLogPage;
