// What: the text someone typed in a search box, without the characters that mean something in a PostgREST filter (a
// comma separates conditions, brackets group them, * and % are wildcards).
// Why: the dashboard search, "Leden" and "Beheer" put what was typed into a filter; without this a search could
// change the filter itself. "Evenementen" cleans its search for a host or staff member the same way.
// Use: const search = cleanSearch(query); for the key of a search and its minimum length (buildMemberNameFilter
// cleans its own search).

export const cleanSearch = (query: string): string => query.replace(/[,()*%\\:"]/g, ' ').trim();

// A search starts at two letters, the dashboard's search and the member searches of its dialogs alike: one letter matches
// nearly everyone, and the database functions behind the searches of Geld and Evenementen refuse less.
export const MIN_SEARCH_LENGTH = 2;
