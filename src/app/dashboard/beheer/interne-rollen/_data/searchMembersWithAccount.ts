// What: looks members with an account up by name, Discord name or handle, as a query: at most five, with their rank.
// Why: "Wie" in the dialog "Interne rol geven" on "Beheer › Interne rollen". Only a member with an account can sign in
// to use a role. Beheer reads every member (RLS), so this is a plain select. What was typed is cleaned before it goes
// into the key (cleanSearch); a search of fewer than two letters finds nobody.
// Use: const found = useQuery(memberWithAccountSearchQuery(search));

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { buildMemberNameFilter } from '@/lib/buildMemberNameFilter';
import { cleanSearch } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';

// A member found by the search.
export type FoundMember = {
	id: number;
	name: string;
	rank: Rank;
};

// How many people the search shows.
const FOUND_LIMIT = 5;

const searchMembersWithAccount = async (search: string): Promise<FoundMember[]> => {
	if (search.length < 2) {
		return [];
	}

	const { data, error } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, rank')
		.not('auth_user_id', 'is', null)
		.or(buildMemberNameFilter(search))
		.order('discord_name')
		.limit(FOUND_LIMIT);

	if (error) {
		throw error;
	}

	return data.map((member) => ({
		id: member.id,
		name: member.display_name ?? member.discord_name,
		rank: member.rank,
	}));
};

// The members found under ['members', 'with-account', search]. While the next search loads, the dialog keeps the
// members it showed, so the choices do not flicker away while you type.
export const memberWithAccountSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'with-account', search],
		queryFn: () => searchMembersWithAccount(search),
		placeholderData: keepPreviousData,
	});
};
