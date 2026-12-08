// What: looks members with an account up by name or Discord handle, as a query: at most eight, with their handle and
// rank. What was typed is cleaned before it goes into the key (cleanSearch); a search of fewer than two letters finds
// nobody.
// Why: "Welk lid" in the dialog "Ko-fi-naam koppelen" on "Geld › Inkomsten". Only Leden may read the members table, so
// this goes through search_money_members(), which searches for Geld and only for those with an account.
// Use: const found = useQuery(moneyMemberSearchQuery(search));

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { cleanSearch } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';

// A member found by the search.
export type FoundMoneyMember = {
	id: number;
	name: string;
	handle: string;
	rank: Rank;
};

const searchMoneyMembers = async (search: string): Promise<FoundMoneyMember[]> => {
	if (search.length < 2) {
		return [];
	}

	const { data, error } = await getSupabase().rpc('search_money_members', { search });

	if (error) {
		throw error;
	}

	return data.map((person) => ({
		id: person.member_id,
		name: person.name,
		handle: person.handle,
		rank: person.rank,
	}));
};

// The members found under ['members', 'money', search]. While the next search loads, the dialog keeps the members it
// showed, so the choices do not flicker away while you type.
export const moneyMemberSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'money', search],
		queryFn: () => searchMoneyMembers(search),
		placeholderData: keepPreviousData,
	});
};
