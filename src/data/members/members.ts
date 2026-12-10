// The members of the server as "Leden" lists and finds them: the list of "Leden › Iedereen" with its counts, and the
// search for the other member of a link. RLS gives members to everyone with access to "Leden"; the database filters
// and searches, because the server has thousands of members.

import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';

import { buildMemberNameFilter } from '@/data/members/buildMemberNameFilter';
import { selectLinkedMembers, toLinkedMember } from '@/data/members/dossier';
import { getSupabase } from '@/data/supabase';
import { cleanSearch } from '@/lib/cleanSearch';
import { formatDate } from '@/lib/formatDates';
import { STANDING_COLUMNS, getStanding, getStandingTag } from '@/lib/members/getStanding';

export type MemberFilter = 'all' | 'staff' | 'warned';

const PAGE_SIZE = 50;

// How many members the search for a link shows.
const SEARCH_RESULT_COUNT = 5;

// The columns of a member that every list of members reads: name, handle, photo, rank, and when they joined and were
// last seen. The global search adds to them.
export const MEMBER_ROW_COLUMNS = 'id, discord_name, display_name, discord_handle, discord_avatar_url, rank, joined_at, created_at, last_seen_at';

// The columns of a member plus their warns and standing ban.
const MEMBER_COLUMNS = `${MEMBER_ROW_COLUMNS}, ${STANDING_COLUMNS}` as const;

// The same for "Met warn", with the warns of STANDING_COLUMNS as an inner join (!inner), so only members with a warn
// that counts come back.
const WARNED_MEMBER_COLUMNS = `${MEMBER_ROW_COLUMNS}, warns!warns_member_id_fkey!inner(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)`;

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
		query = query.or(buildMemberNameFilter(search));
	}

	return query;
};

// One page of members, from `offset` on, with their status worked out. What was typed goes through cleanSearch, so the
// search cannot change the filter.
const loadMembers = async (filter: MemberFilter, search: string, offset: number) => {
	const { data } = await buildMembersQuery(filter, cleanSearch(search), false)
		.order('discord_name')
		.order('id')
		.range(offset, offset + PAGE_SIZE - 1)
		.throwOnError();

	return data.map((member) => ({
		id: member.id,
		name: member.display_name ?? member.discord_name,
		handle: `@${member.discord_handle}`,
		avatarUrl: member.discord_avatar_url ?? undefined,
		rank: member.rank,
		memberSince: formatDate(member.joined_at ?? member.created_at, 'shortMonthWithYear'),
		lastSeenAt: member.last_seen_at,
		status: getStandingTag(getStanding(member.warns, member.bans.length > 0)),
	}));
};

// How many members one filter has, without the search: the database counts them, without sending the rows.
const countMembers = async (filter: MemberFilter): Promise<number> => {
	const { count } = await buildMembersQuery(filter, '', true).throwOnError();

	return count ?? 0;
};

const loadMemberCounts = async (): Promise<Record<MemberFilter, number>> => {
	const [all, staff, warned] = await Promise.all([countMembers('all'), countMembers('staff'), countMembers('warned')]);

	return {
		all,
		staff,
		warned,
	};
};

// The members of "Leden › Iedereen" for one filter and what was typed, as one list of every page of 50 loaded so far
// ("Meer laden" loads the next). While another filter or search loads, the list keeps the members it showed.
export const membersQuery = (filter: MemberFilter, search: string) => infiniteQueryOptions({
	queryKey: ['members', 'list', filter, search],
	queryFn: ({ pageParam }) => loadMembers(filter, search, pageParam),
	initialPageParam: 0,
	// A full page means there may be more; the next page starts after every member loaded so far.
	getNextPageParam: (lastPage, allPages) => (lastPage.length === PAGE_SIZE ? allPages.flat().length : undefined),
	select: (data) => data.pages.flat(),
	placeholderData: keepPreviousData,
});

// How many members each filter of "Leden › Iedereen" has. The counts leave the search out, so they load once, apart
// from the list.
export const memberCountsQuery = () => queryOptions({
	queryKey: ['members', 'counts'],
	queryFn: loadMemberCounts,
});

// Up to five members whose name or Discord name holds what was typed, leaving out one member: "Met wie" in the dialog
// "Koppeling toevoegen" leaves out the member of the dossier itself. An empty search finds nobody.
const searchMembers = async (search: string, exceptId: number) => {
	if (!search) {
		return [];
	}

	const { data } = await selectLinkedMembers()
		.or(buildMemberNameFilter(search))
		.neq('id', exceptId)
		.order('discord_name')
		.limit(SEARCH_RESULT_COUNT)
		.throwOnError();

	return data.map(toLinkedMember);
};

// The members found, shaped as a dossier shows the other member of a link. What was typed is cleaned before it goes
// into the key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker
// away.
export const memberSearchQuery = (query: string, exceptId: number) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'search', search, exceptId],
		queryFn: () => searchMembers(search, exceptId),
		placeholderData: keepPreviousData,
	});
};
