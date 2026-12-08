// What: loads the members of "Leden › Iedereen" in pages of 50, filtered and searched in the database, with their rank
// and where they stand, as an infinite query (membersQuery); and how many members each filter has (memberCountsQuery).
// Why: the server has thousands of members, so the database filters and searches, and "Meer laden" loads the next 50.
// What was typed goes through cleanSearch here, so the search cannot change the filter. The counts beside the filters
// leave the search out, so they load once, apart from the list.
// Use: const members = useInfiniteQuery(membersQuery(filter, search)); const counts = useQuery(memberCountsQuery());

import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';

import { cleanSearch } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';
import { getStanding, getStandingTag } from '@/lib/getStanding';
import type { StandingTag } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';

export type MemberFilter = 'all' | 'staff' | 'warned';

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

const PAGE_SIZE = 50;

// The columns of a member plus their warns and standing ban. A member row has three links to warns (the member, who
// gave it, who revoked it), so the embed names the one it means.
const MEMBER_COLUMNS = 'id, discord_name, display_name, discord_handle, discord_avatar_url, rank, joined_at, created_at, last_seen_at, warns!warns_member_id_fkey(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)';

// The same for "Met warn": the warns are an inner join (!inner), so only members with a warn that counts come back.
const WARNED_MEMBER_COLUMNS = 'id, discord_name, display_name, discord_handle, discord_avatar_url, rank, joined_at, created_at, last_seen_at, warns!warns_member_id_fkey!inner(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)';

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'short',
	year: 'numeric',
});

// A query for the list or, with `isCount`, only how many there are, with the filter and the search applied.
const buildMembersQuery = (filter: MemberFilter, search: string, isCount: boolean) => {
	const members = getSupabase().from('members');
	const countOptions = isCount
		? {
			count: 'exact' as const,
			head: true,
		}
		: undefined;
	let query = filter === 'warned'
		? members.select(WARNED_MEMBER_COLUMNS, countOptions)
		: members.select(MEMBER_COLUMNS, countOptions);

	// Only a ban that stands counts for the status.
	query = query.is('bans.lifted_at', null);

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

// Loads one page of members, from `offset` on, with their status worked out.
const loadMembers = async (filter: MemberFilter, search: string, offset: number): Promise<MemberRow[]> => {
	const { data, error } = await buildMembersQuery(filter, cleanSearch(search), false)
		.order('discord_name')
		.order('id')
		.range(offset, offset + PAGE_SIZE - 1);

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

// How many members one filter has, without the search: the database counts them, without sending the rows.
const countMembers = async (filter: MemberFilter): Promise<number> => {
	const { count, error } = await buildMembersQuery(filter, '', true);

	if (error) {
		throw error;
	}

	return count ?? 0;
};

const loadMemberCounts = async (): Promise<MemberCounts> => {
	const [all, staff, warned] = await Promise.all([countMembers('all'), countMembers('staff'), countMembers('warned')]);

	return {
		all,
		staff,
		warned,
	};
};

// The members for one filter and what was typed under ['members', 'list', filter, search], as one list of every page
// loaded so far. While another filter or search loads, the list keeps the members it showed.
export const membersQuery = (filter: MemberFilter, search: string) => infiniteQueryOptions({
	queryKey: ['members', 'list', filter, search],
	queryFn: ({ pageParam }) => loadMembers(filter, search, pageParam),
	initialPageParam: 0,
	// A full page means there may be more; the next page starts after every member loaded so far.
	getNextPageParam: (lastPage, allPages) => (lastPage.length === PAGE_SIZE ? allPages.flat().length : undefined),
	select: (data) => data.pages.flat(),
	placeholderData: keepPreviousData,
});

// The counts under ['members', 'counts'], so a warn or a ban in a dossier loads them again too.
export const memberCountsQuery = () => queryOptions({
	queryKey: ['members', 'counts'],
	queryFn: loadMemberCounts,
});
