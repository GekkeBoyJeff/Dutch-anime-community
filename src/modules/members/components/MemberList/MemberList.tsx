import { useInfiniteQuery } from '@tanstack/react-query';

import { cleanSearch } from '@/lib/cleanSearch';
import { countDaysAgo, formatDate } from '@/lib/formatDates';
import { RANK_LABELS } from '@/lib/ranksAndRoles';
import { buildDossierUrl } from '@/lib/urls/buildMemberUrls';
import Button from '@/materials/basics/Button/Button';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import type { MemberFilter } from '@/modules/members/data/members';
import { membersQuery } from '@/modules/members/data/members';

export type MemberListProps = {
	// Which members: everyone, the staff, or those with a warn that counts.
	filter: MemberFilter;
	// What was typed in the search box, once typing pauses.
	search: string;
};

// "Vandaag", "Gisteren", "3 dagen", "1 week", or the day ("8 nov") when it is longer ago.
const formatLastSeenAgo = (value: string | null): string => {
	if (!value) {
		return '';
	}

	const days = countDaysAgo(value);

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

	return formatDate(value, 'shortDay');
};

/**
 * MemberList is the list of members on "Leden › Iedereen" for one filter and search, 50 at a time, with "Meer laden"
 * for the next 50. It loads them itself, under the filter bar of the page, so the search box stays put while a new
 * search loads.
 *
 * One error for every load that fails: the first page, a new search or filter, or "Meer laden"; its retry tries that
 * load again. While a new search loads, the list keeps the members it showed.
 */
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

	// Until the first page or an error is there, the list draws nothing, so the page has no empty row under the filters.
	if (!members.isError && !rows) {
		return null;
	}

	return (
		<div className="member-list">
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
								url: buildDossierUrl(member.id),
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
					value="Meer laden"
					isPending={members.isFetchingNextPage}
					onClick={() => members.fetchNextPage()}
				/>
			)}
		</div>
	);
};

export default MemberList;
