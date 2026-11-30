// What: one cell of a csv file, in quotes with any quote inside doubled, so a comma, semicolon or line break stays in
// its cell; a cell that starts with = + - @ or a tab gets an apostrophe in front, so it stays text.
// Why: names and open answers are typed by anyone, also without an account. Excel runs a cell that starts with = as a
// formula, and =HYPERLINK(…) can leak data. Evenementen (the sign-up list) and Inhoud (survey answers) both export csv.
// Use: row.map(formatCsvCell).join(';') → "Noor";"'=1+1"

export const formatCsvCell = (value: string): string => {
	const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

	return `"${safe.replaceAll('"', '""')}"`;
};
