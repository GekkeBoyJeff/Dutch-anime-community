// Finding a member to put in the staff or to host a part of the programme. The event team may not read the members
// table, so this goes through search_hosts(), which answers only the event team.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { cleanSearch } from '@/lib/cleanSearch';

const searchHosts = async (search: string) => {
	if (search.length < 2) {
		return [];
	}

	const { data } = await getSupabase().rpc('search_hosts', { search }).throwOnError();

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
