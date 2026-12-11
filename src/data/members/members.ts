// The members of the server as "Leden" lists them: the list of "Leden › Iedereen" with its counts, and the numbers the
// leaders' "Start" shows. RLS gives members and tickets to everyone with access to "Leden"; the database filters,
// searches and counts, because the server has thousands of members.

import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';

import { buildMemberNameFilter } from '@/data/members/buildMemberNameFilter';
import { getSupabase } from '@/data/supabase';
import { cleanSearch } from '@/lib/cleanSearch';
import { formatDate } from '@/lib/formatDates';
import { getStartOfWeek } from '@/lib/getStartOfWeek';
import { STANDING_COLUMNS, getStanding, getStandingTag } from '@/lib/members/getStanding';

export type MemberFilter = 'all' | 'staff' | 'warned';

const PAGE_SIZE = 50;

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

// The first of this month, in the browser's time (Dutch time for the members).
const getStartOfMonth = (now: Date): Date => new Date(now.getFullYear(), now.getMonth(), 1);

// Three counts. head: true only counts, without reading the rows.
const loadMemberNumbers = async () => {
	const supabase = getSupabase();
	const now = new Date();
	const [members, newMembers, tickets] = await Promise.all([
		supabase.from('members').select('id', {
			count: 'exact',
			head: true,
		}).eq('in_server', true).throwOnError(),
		supabase.from('members').select('id', {
			count: 'exact',
			head: true,
		}).eq('in_server', true).gte('created_at', getStartOfMonth(now).toISOString()).throwOnError(),
		supabase.from('tickets').select('id', {
			count: 'exact',
			head: true,
		}).gte('opened_at', getStartOfWeek(now).toISOString()).throwOnError(),
	]);

	return {
		memberCount: members.count ?? 0,
		newMembersThisMonth: newMembers.count ?? 0,
		ticketsThisWeek: tickets.count ?? 0,
	};
};

// The numbers of "Leden" on the leaders' "Start": the members in the server, how many of them joined this month, and
// the tickets opened this week.
export const memberNumbersQuery = () => queryOptions({
	queryKey: ['members', 'numbers'],
	queryFn: loadMemberNumbers,
});
