// What: saves rows as a csv file: every cell in quotes, separated by semicolons, with a byte order mark in front.
// Why: Excel with Dutch settings reads a semicolon as the column break (a comma is the decimal sign there) and the
// byte order mark as UTF-8, so the columns and a name like "Enquête" come out right. The sign-up list ("Evenementen")
// and a survey's answers ("Inhoud") export this way.
// Use: downloadCsv([['Naam', 'Status'], ['Noor', 'Gaat']], 'aanmeldingen.csv');

import { downloadFile } from '@/lib/downloadFile';

// Any quote inside a cell is doubled, so a semicolon or line break stays in its cell; a cell that starts with = + - @,
// a tab or a carriage return gets an apostrophe in front, so it stays text. Names and open answers are typed by anyone, also
// without an account, and Excel runs a cell that starts with = as a formula: =HYPERLINK(…) can leak data.
const formatCsvCell = (value: string): string => {
	const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

	return `"${safe.replaceAll('"', '""')}"`;
};

// The character U+FEFF, which tells Excel the file is UTF-8.
const BYTE_ORDER_MARK = '\uFEFF';

export const downloadCsv = (rows: string[][], fileName: string) => {
	const text = rows.map((row) => row.map(formatCsvCell).join(';')).join('\r\n');

	downloadFile(new Blob([`${BYTE_ORDER_MARK}${text}`], { type: 'text/csv;charset=utf-8' }), fileName);
};
