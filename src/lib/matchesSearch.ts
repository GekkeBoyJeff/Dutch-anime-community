// What: whether what was typed in a list's search field is found in the texts of one row, whatever their capitals;
// an empty or blank search matches every row.
// Why: every dashboard list that is loaded whole filters as you type, and all must match the same way.
// Use: rows.filter((ban) => matchesSearch([ban.name, ban.handle, ban.reason], query))

export const matchesSearch = (texts: (string | null | undefined)[], query: string): boolean => {
	const search = query.trim().toLowerCase();

	// join() writes null and undefined as nothing.
	return !search || texts.join(' ').toLowerCase().includes(search);
};
