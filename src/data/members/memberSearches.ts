// The member searches another subject's screens offer. Each is its own query, because each reads members through that
// subject's RLS policy: "Wie" on "Beheer › Interne rollen" finds members with an account through "Beheer reads every
// member".

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { buildMemberNameFilter } from '@/data/members/buildMemberNameFilter';
import { getSupabase } from '@/data/supabase';
import { cleanSearch } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';

// A member a search found.
export type FoundMember = {
	id: number;
	name: string;
	rank: Rank;
};

// How many people the search shows.
const FOUND_LIMIT = 5;

// Up to five members with an account whose name, Discord name or handle holds what was typed: only a member with an
// account can sign in to use a role. A search of fewer than two letters finds nobody.
const searchMembersWithAccount = async (search: string): Promise<FoundMember[]> => {
	if (search.length < 2) {
		return [];
	}

	const { data } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, rank')
		.not('auth_user_id', 'is', null)
		.or(buildMemberNameFilter(search))
		.order('discord_name')
		.limit(FOUND_LIMIT)
		.throwOnError();

	return data.map((member) => ({
		id: member.id,
		name: member.display_name ?? member.discord_name,
		rank: member.rank,
	}));
};

// The members found for "Wie" in the dialog "Interne rol geven". What was typed is cleaned before it goes into the
// key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker away.
export const memberWithAccountSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'with-account', search],
		queryFn: () => searchMembersWithAccount(search),
		placeholderData: keepPreviousData,
	});
};
