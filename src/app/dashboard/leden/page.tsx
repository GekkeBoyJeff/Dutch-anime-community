'use client';

// 'use client' makes this page also run in the browser: it loads the members there, with the signed-in member's
// session, and searches as you type.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { cleanSearch } from '@/lib/cleanSearch';
import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { countDaysAgo } from '@/lib/formatWhen';
import { getStanding, getStandingTag } from '@/lib/getStanding';
import type { StandingTag } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import './members.scss';

// "Leden › Iedereen", at /dashboard/leden/: every member the dashboard knows from Discord, with their rank and where
// they stand (a warn, a ban). Searching and filtering happen in the database, because the server has thousands of
// members: the page loads them in pages of 50.

type MemberFilter = 'all' | 'staff' | 'warned';

// One member in the list.
type MemberRow = {
	id: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	rank: Rank;
	memberSince: string;
	lastSeenAt: string | null;
	status: StandingTag;
};

type MemberCounts = Record<MemberFilter, number>;

const FILTERS: { value: MemberFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'staff',
		label: 'Staff',
	},
	{
		value: 'warned',
		label: 'Met warn',
	},
];

const PAGE_SIZE = 50;

// The columns of a member plus their warns and standing ban. A member row has three links to warns (the member, who
// gave it, who revoked it), so the embed names the one it means.
const MEMBER_COLUMNS = 'id, discord_name, display_name, discord_handle, discord_avatar_url, rank, joined_at, created_at, last_seen_at, warns!warns_member_id_fkey(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)';

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'short',
	year: 'numeric',
});

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

// "Vandaag", "Gisteren", "3 dagen", "1 week", or the day ("8 nov") when it is longer ago.
const formatLastSeenAgo = (value: string | null): string => {
	if (!value) {
		return '';
	}

	const days = countDaysAgo(new Date(value));

	if (days <= 0) {
		return 'Vandaag';
	}

	if (days === 1) {
		return 'Gisteren';
	}

	if (days < 7) {
		return `${days} dagen`;
	}

	if (days < 14) {
		return '1 week';
	}

	return DAY_FORMAT.format(new Date(value)).replace('.', '');
};

// A query for the list or a count, with the filter and the search applied. For "Met warn" the warns are an inner join
// (!inner), so only members with a warn that counts come back.
const buildMembersQuery = (filter: MemberFilter, search: string, columns: string, isCount: boolean) => {
	const supabase = getSupabase();
	const warnsEmbed = filter === 'warned' ? 'warns!warns_member_id_fkey!inner(' : 'warns!warns_member_id_fkey(';
	let query = supabase
		.from('members')
		.select(columns.replace('warns!warns_member_id_fkey(', warnsEmbed), isCount
			? {
				count: 'exact',
				head: true,
			}
			: undefined)
		// Only a ban that stands counts for the status.
		.is('bans.lifted_at', null);

	if (filter === 'staff') {
		query = query.neq('rank', 'member');
	}

	if (filter === 'warned') {
		query = query
			.is('warns.revoked_at', null)
			.is('warns.merged_into', null)
			.gt('warns.counts_until', new Date().toISOString());
	}

	if (search) {
		query = query.or(`display_name.ilike.*${search}*,discord_name.ilike.*${search}*,discord_handle.ilike.*${search}*`);
	}

	return query;
};

// Loads one page of members, with their status worked out.
const loadMembers = async (filter: MemberFilter, search: string, offset: number): Promise<MemberRow[]> => {
	const { data, error } = await buildMembersQuery(filter, search, MEMBER_COLUMNS, false)
		.order('discord_name')
		.order('id')
		.range(offset, offset + PAGE_SIZE - 1)
		.overrideTypes<{
			id: number;
			discord_name: string;
			display_name: string | null;
			discord_handle: string;
			discord_avatar_url: string | null;
			rank: Rank;
			joined_at: string | null;
			created_at: string;
			last_seen_at: string | null;
			warns: { colour: 'yellow' | 'red'; counts_until: string; merged_into: number | null; revoked_at: string | null }[];
			bans: { lifted_at: string | null }[];
		}[], { merge: false }>();

	if (error) {
		throw error;
	}

	return data.map((member) => {
		const standing = getStanding(member.warns, member.bans.length > 0);

		return {
			id: member.id,
			name: member.display_name ?? member.discord_name,
			handle: `@${member.discord_handle}`,
			avatarUrl: member.discord_avatar_url ?? undefined,
			rank: member.rank,
			memberSince: MONTH_FORMAT.format(new Date(member.joined_at ?? member.created_at)).replace('.', ''),
			lastSeenAt: member.last_seen_at,
			status: getStandingTag(standing),
		};
	});
};

// How many members each filter has, without the search.
const loadCounts = async (): Promise<MemberCounts> => {
	const results = await Promise.all(FILTERS.map((filter) => buildMembersQuery(filter.value, '', 'id, warns!warns_member_id_fkey(id), bans!bans_member_id_fkey(id)', true)));
	const counts: MemberCounts = {
		all: 0,
		staff: 0,
		warned: 0,
	};

	FILTERS.forEach((filter, index) => {
		const result = results[index];

		if (result?.error) {
			throw result.error;
		}

		counts[filter.value] = result?.count ?? 0;
	});

	return counts;
};

const MembersPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [filter, setFilter] = useState<MemberFilter>('all');
	const [query, setQuery] = useState('');
	const [members, setMembers] = useState<MemberRow[]>();
	const [counts, setCounts] = useState<MemberCounts>();
	const [hasMore, setHasMore] = useState(false);
	const [hasFailed, setHasFailed] = useState(false);
	const search = cleanSearch(query);

	const showMembers = useCallback(() => {
		setHasFailed(false);
		loadMembers(filter, search, 0)
			.then((rows) => {
				setMembers(rows);
				setHasMore(rows.length === PAGE_SIZE);
			})
			.catch(() => setHasFailed(true));
	}, [filter, search]);

	useEffect(() => {
		// Waits a moment after typing, so the database is not asked for every letter.
		const timer = setTimeout(showMembers, search ? 250 : 0);

		return () => clearTimeout(timer);
	}, [showMembers, search]);

	useEffect(() => {
		loadCounts()
			.then(setCounts)
			.catch(() => setHasFailed(true));
	}, []);

	const handleMore = () => {
		loadMembers(filter, search, members?.length ?? 0)
			.then((rows) => {
				setMembers([...(members ?? []), ...rows]);
				setHasMore(rows.length === PAGE_SIZE);
			})
			.catch(() => setHasFailed(true));
	};

	return (
		<div className="members">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
			/>

			<div className="members-filters">
				<TextInput
					type="search"
					size="small"
					icon="search"
					placeholder="Naam of Discord-naam"
					aria-label="Zoek een lid op naam of Discord-naam"
					value={query}
					onChange={(change) => setQuery(change.target.value)}
				/>
				<SegmentedControl
					items={FILTERS.map((option) => ({
						value: option.value,
						label: option.label,
						count: counts?.[option.value],
					}))}
					value={filter}
					ariaLabel="Welke leden"
					onValueChange={setFilter}
				/>
			</div>

			{hasFailed && (
				<InlineError
					text="De leden zijn niet geladen."
					onRetry={showMembers}
				/>
			)}

			{members && members.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={search ? `Niemand gevonden voor "${query.trim()}".` : 'Hier staat nog niemand.'}
				/>
			)}

			{members && members.length > 0 && (
				<DataTable
					columns={[
						{
							heading: 'Naam',
						},
						{
							heading: 'Rang',
							isDetail: true,
						},
						{
							heading: 'Status',
						},
						{
							heading: 'Lid sinds',
							isDetail: true,
						},
						{
							heading: 'Laatst gezien',
							isDetail: true,
						},
					]}
					items={members.map((member): DataTableItem => ({
						id: member.id,
						cells: [
							{
								kind: 'title',
								value: member.name,
								url: `/dashboard/leden/lid/?id=${member.id}`,
								sub: member.handle,
								avatar: {
									src: member.avatarUrl,
								},
							},
							{
								kind: 'tag',
								value: RANK_LABELS[member.rank],
								tone: member.rank === 'member' ? 'default' : 'purple',
							},
							{
								kind: 'tag',
								value: member.status.value,
								tone: member.status.tone,
							},
							{
								kind: 'text',
								value: member.memberSince,
							},
							{
								kind: 'text',
								value: formatLastSeenAgo(member.lastSeenAt),
								tone: 'quiet',
							},
						],
					}))}
				/>
			)}

			{hasMore && (
				<Button
					variant="outline"
					size="small"
					value="Meer laden"
					onClick={handleMore}
					className="members-more"
				/>
			)}
		</div>
	);
};

export default MembersPage;
