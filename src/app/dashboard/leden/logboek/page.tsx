'use client';

// 'use client' makes this page also run in the browser: it loads the log there, with the signed-in member's session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatWhen } from '@/lib/formatWhen';
import { getDetailText } from '@/lib/getDetailText';
import { getSupabase } from '@/lib/supabase';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { LINK_KIND_LABELS } from '../lid/History';
import type { LinkKind } from '../lid/loadDossier';

import '../leden.scss';

// "Leden › Logboek", at /dashboard/leden/logboek/: every moderation step (warns, bans, notes, koppelingen) with who
// did it and when. The rows come from the audit log, which the database writes itself and nobody can change; RLS gives
// Leden only these steps ("Beheer › Logboek" has the rest).

type MemberLogFilter = 'all' | 'warns' | 'bans' | 'links';

type MemberLogRow = {
	id: number;
	createdAt: string;
	who: string;
	whoAvatarUrl?: string;
	what: string;
	group: MemberLogFilter;
};

type MemberLogPerson = {
	name: string;
	avatarUrl?: string;
};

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

// The newest steps the page loads; the search and filters work on these.
const LOG_LIMIT = 300;

// An unban comes from Amelia, after the unban server, so she is the one who did it.
const AMELIA: MemberLogPerson = {
	name: 'Amelia',
	avatarUrl: AMELIA_PHOTO,
};

// One step as a short Dutch sentence ("Rode warn voor Name Surname · ticket-0418"), and the filter it belongs to.
const buildLogSentence = (action: string, subject: string, details: unknown, people: Map<number, MemberLogPerson>): { what: string; group: MemberLogFilter } => {
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const ticket = getDetailText(details, 'ticket');
	const other = people.get(Number(getDetailText(details, 'other_member_id')))?.name ?? 'Verwijderd lid';
	const kind = LINK_KIND_LABELS[getDetailText(details, 'kind') as LinkKind] ?? '';

	switch (action) {
		case 'warn_given':
			return {
				what: [`${colour} warn voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'warns',
			};
		case 'warn_revoked':
			return {
				what: `${colour} warn van ${subject} ingetrokken`,
				group: 'warns',
			};
		case 'ban_given':
			return {
				what: [`Ban voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'bans',
			};
		case 'ban_lifted':
			return {
				what: `Ban van ${subject} opgeheven`,
				group: 'bans',
			};
		case 'link_added':
			return {
				what: `Koppeling ${subject} en ${other} · ${kind.toLowerCase()}`,
				group: 'links',
			};
		case 'link_removed':
			return {
				what: `Koppeling ${subject} en ${other} weggehaald`,
				group: 'links',
			};
		case 'note_removed':
			return {
				what: `Notitie bij ${subject} verwijderd`,
				group: 'all',
			};
		default:
			return {
				what: `Notitie bij ${subject}`,
				group: 'all',
			};
	}
};

// Loads the steps and the names and photos of everyone they mention.
const loadLog = async (): Promise<MemberLogRow[]> => {
	const supabase = getSupabase();
	const { data: steps, error } = await supabase
		.from('audit_log')
		.select('id, created_at, action, actor_member_id, subject_member_id, details')
		.in('action', ['warn_given', 'warn_revoked', 'ban_given', 'ban_lifted', 'note_added', 'note_removed', 'link_added', 'link_removed'])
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

	const people = new Map<number, MemberLogPerson>(members.map((member) => [member.id, {
		name: member.display_name ?? member.discord_name,
		avatarUrl: member.discord_avatar_url ?? undefined,
	}]));

	return steps.map((step) => {
		const actor = step.actor_member_id ? people.get(step.actor_member_id) : AMELIA;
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

const LogPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [rows, setRows] = useState<MemberLogRow[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<MemberLogFilter>('all');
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

			<div className="leden-filters">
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
								value: formatWhen(row.createdAt),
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
};

export default LogPage;
