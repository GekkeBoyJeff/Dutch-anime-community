// What: the PostgREST filter that finds the members whose display name, Discord name or Discord handle holds a search.
// It cleans the search first (cleanSearch), so what was typed can never change the filter itself.
// Why: "Leden" (the list, "Met wie" in a dossier), "Beheer › Interne rollen" ("Wie" when giving a role) and the
// dashboard search (⌘K) all find a member by name, and should find the same members for the same letters.
// Use: .or(buildMemberNameFilter(search))

import { cleanSearch } from '@/lib/cleanSearch';

export const buildMemberNameFilter = (search: string): string => {
	const cleanedSearch = cleanSearch(search);

	return `display_name.ilike.*${cleanedSearch}*,discord_name.ilike.*${cleanedSearch}*,discord_handle.ilike.*${cleanedSearch}*`;
};
