// What: the text of a little HTML (an answer, a closing), a line per line: each <br> and the end of each paragraph
// becomes a new line, and the tags go. The HTML is read in a document of its own, where nothing runs.
// Why: an answer's plain text (the search, the preview in the list and the text part of its mail) and the closing in
// short under a sent answer must read HTML the same way.
// Use: const body = toPlainText(html).trim();

export const toPlainText = (html: string): string => {
	const lines = html.replace(/<br\s*\/?>|<\/p>/gi, '\n');

	return new DOMParser().parseFromString(lines, 'text/html').body.textContent ?? '';
};
