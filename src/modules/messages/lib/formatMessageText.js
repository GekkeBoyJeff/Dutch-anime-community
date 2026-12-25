// The text of a message: what a conversation without a subject is called, a text without the greeting it opens with,
// and HTML as plain text.

// What a mail conversation without a subject is called: "(geen onderwerp)". "Berichten › Mail" (its list, the open
// conversation and its toasts) and the tab "Mail" of a convention name such a conversation, and must name it the same
// way.
export const NO_SUBJECT = '(geen onderwerp)';

// A first line of at most a few words that starts with a greeting, and the empty lines after it.
const GREETING_LINE = /^\s*(?:hoi|hallo|hey|hi|beste|dag|lieve|geachte|goedemorgen|goedemiddag|goedenavond)\b[^\n]{0,40}\n+/i;

// The text of a message without the greeting it opens with on a line of its own ("Hoi Bram,"). The lists of
// "Formulieren" and "Mail" show the start of the newest text under the subject, where a greeting says nothing about
// what the message is about.
export const removeGreeting = (text: string): string => text.replace(GREETING_LINE, '');

// The text of a little HTML (an answer, a closing), a line per line: each <br> and the end of each paragraph becomes a
// new line, and the tags go. The HTML is read in a document of its own, where nothing runs. An answer's plain text (the
// search, the preview in the list and the text part of its mail) and the closing in short under a sent answer must read
// HTML the same way.
export const toPlainText = (html: string): string => {
	const lines = html.replace(/<br\s*\/?>|<\/p>/gi, '\n');

	return new DOMParser().parseFromString(lines, 'text/html').body.textContent ?? '';
};
