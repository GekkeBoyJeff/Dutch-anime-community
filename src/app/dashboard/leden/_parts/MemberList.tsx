'use client';

// 'use client' makes this list also run in the browser: it loads the members there, with the signed-in member's
// session.

import { useInfiniteQuery } from '@tanstack/react-query';

import { cleanSearch } from '@/lib/cleanSearch';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { countDaysAgo } from '@/lib/formatWhen';
import Button from '@/materials/basics/Button/Button';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';

import { membersQuery } from '../_data/loadMembers';
import type { MemberFilter } from '../_data/loadMembers';

// The members on "Leden › Iedereen" for one filter and search, 50 at a time, with "Meer laden" for the next 50. It
// loads them itself, under the filter bar of the page, so the search box stays put while a new search loads.

type MemberListProps = {
	// Which members: everyone, the staff, or those with a warn that counts.
	filter: MemberFilter;
	// What was typed in the search box, once typing pauses.
	search: string;
};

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

// One error for every load that fails: the first page, a new search or filter, or "Meer laden"; its retry tries that
// load again. While a new search loads, the list keeps the members it showed.
const MemberList = ({
	filter,
	search,
}: MemberListProps) => {
	const members = useInfiniteQuery(membersQuery(filter, search));
	const rows = members.data;

	const handleRetry = () => {
		if (members.isFetchNextPageError) {
			members.fetchNextPage();
			return;
		}

		members.refetch();
	};

	return (
		<>
			{members.isError && (
				<InlineError
					text="De leden zijn niet geladen."
					onRetry={handleRetry}
				/>
			)}

			{rows && rows.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={cleanSearch(search) ? `Niemand gevonden voor "${search.trim()}".` : 'Hier staat nog niemand.'}
				/>
			)}

			{rows && rows.length > 0 && (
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
					items={rows.map((member): DataTableItem => ({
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

			{members.hasNextPage && (
				<Button
					variant="outline"
					size="small"
					value="Meer laden"
					disabled={members.isFetchingNextPage}
					onClick={() => members.fetchNextPage()}
				/>
			)}
		</>
	);
};

export default MemberList;
