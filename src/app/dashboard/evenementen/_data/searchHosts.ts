// What: looks members with an account up by name or Discord handle, as a query: at most eight, with their photo.
// Why: "Staff toevoegen" (a con's "Staff" tab and its form) and the host of a programme part both pick a member by
// name. The event team may not read the members table, so this goes through search_hosts(), which answers only the
// event team. What was typed is cleaned before it goes into the key (cleanSearch); a search of fewer than two letters
// finds nobody.
// Use: const found = useQuery(hostSearchQuery(search));

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { cleanSearch } from '@/lib/cleanSearch';
import { getSupabase } from '@/lib/supabase';

// A member found by the search.
type FoundHost = {
	memberId: number;
	name: string;
	// Their Discord photo, when they have one.
	avatarUrl?: string;
};

const searchHosts = async (search: string): Promise<FoundHost[]> => {
	if (search.length < 2) {
		return [];
	}

	const { data, error } = await getSupabase().rpc('search_hosts', { search });

	if (error) {
		throw error;
	}

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		avatarUrl: member.avatar_url ?? undefined,
	}));
};

// The members found under ['members', 'hosts', search]. While the next search loads, the dialog keeps the members it
// showed, so the choices do not flicker away while you type.
export const hostSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'hosts', search],
		queryFn: () => searchHosts(search),
		placeholderData: keepPreviousData,
	});
};
