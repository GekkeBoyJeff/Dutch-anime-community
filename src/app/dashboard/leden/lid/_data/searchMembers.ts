// What: looks members up by name or Discord name, leaving out one member, as a query: at most five, as the other member
// of a link.
// Why: "Met wie" in the dialog "Koppeling toevoegen" on a dossier, which leaves out the member of the dossier itself.
// What was typed goes through cleanSearch, so the search cannot change the filter. A member found is shaped as a
// dossier shows the other member of a link (toLinkedMember).
// Use: const results = useQuery(memberSearchQuery(search, member.id));

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { cleanSearch } from '@/lib/cleanSearch';
import { getSupabase } from '@/lib/supabase';

import { LINKED_MEMBER_COLUMNS, toLinkedMember } from './loadDossier';
import type { LinkedMember } from './loadDossier';

// How many members the search shows.
const RESULT_COUNT = 5;

const searchMembers = async (query: string, exceptId: number): Promise<LinkedMember[]> => {
	const search = cleanSearch(query);

	if (!search) {
		return [];
	}

	const { data, error } = await getSupabase()
		.from('members')
		.select(LINKED_MEMBER_COLUMNS)
		.or(`display_name.ilike.*${search}*,discord_name.ilike.*${search}*,discord_handle.ilike.*${search}*`)
		.neq('id', exceptId)
		.order('discord_name')
		.limit(RESULT_COUNT);

	if (error) {
		throw error;
	}

	return data.map(toLinkedMember);
};

// The members found under ['members', 'search', query, exceptId]. While the next search loads, the dialog keeps the
// members it showed, so the choices do not flicker away while you type.
export const memberSearchQuery = (query: string, exceptId: number) => queryOptions({
	queryKey: ['members', 'search', query, exceptId],
	queryFn: () => searchMembers(query, exceptId),
	placeholderData: keepPreviousData,
});
