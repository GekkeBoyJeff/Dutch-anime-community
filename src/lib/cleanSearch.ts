// What: the text someone typed in a search box, without the characters that mean something in a PostgREST filter (a
// comma separates conditions, brackets group them, * and % are wildcards).
// Why: the dashboard search and "Leden" both put what was typed into a filter; without this a search could change the
// filter itself.
// Use: const search = cleanSearch(query); then .or(`display_name.ilike.*${search}*,discord_handle.ilike.*${search}*`)

export const cleanSearch = (query: string): string => query.replace(/[,()*%\\:"]/g, ' ').trim();
