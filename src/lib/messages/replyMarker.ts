// What: the line at the top of every answer from "Berichten", above which a reply is typed, and the cut of a mail that
// came in to what was typed in it: everything from the quote of an earlier mail on goes.
// Why: a mail app sends a reply with the whole earlier mail quoted under it, and "Berichten" shows a conversation as a
// chat, without remnants of earlier answers. The whole mail stays stored; only its bubble is cut, so a mail that came
// in before this cut existed reads as a chat too. mail-sync puts the same line at the top of an answer
// (supabase/functions/mail-sync/answers.ts), and the closing's preview shows it.
// Use: text: cutQuotedReply(mail.body)

export const REPLY_MARKER = '##- Typ je antwoord boven deze regel -##';

// The line a mail app writes above a quote: "Op … het volgende geschreven:" or "Op … schreef:" (Dutch apps) or
// "On … wrote:" (English), on one line or wrapped over two.
const WROTE_OPENING = /^(op|on)\s/i;
const WROTE_CLOSING = /(het volgende geschreven|schreef|wrote)\s*:\s*$/i;

// The head Outlook writes above a quote ("Van:" with "Verzonden:" or "Sent:" under it), with a row of underscores above
// it, and the line "-----Oorspronkelijk bericht-----" that some apps write above a quote with or without that head.
const HEAD_OPENING = /^(van|from):\s/i;
const HEAD_DATE = /^(verzonden|sent|datum|date):\s/i;
const UNDERSCORES = /^_{20,}$/;
const ORIGINAL_MAIL = /^-{2,}\s*(oorspronkelijk bericht|original message)\s*-{2,}$/i;

// How many lines under "Van:" are looked at for its date line.
const HEAD_LINES = 3;

// A line as a mail app may quote it: without the quote marks and the invisible characters some apps put in front.
const toPlainLine = (line: string): string => line.replace(/^[\s>\uFEFF\u200B]+/, '').trimEnd();

// Whether Outlook's head starts at this place: "Van:" with its date line a few lines under it.
const isHeadStart = (lines: string[], place: number): boolean => {
	const headLines = lines.slice(place + 1, place + 1 + HEAD_LINES).map(toPlainLine);

	return HEAD_OPENING.test(toPlainLine(lines[place] ?? '')) && headLines.some((headLine) => HEAD_DATE.test(headLine));
};

// Whether a quote of an earlier mail starts at this place: the reply line, what a mail app writes above a quote, or
// Outlook's head with the underscores above it.
const isQuoteStart = (lines: string[], place: number): boolean => {
	const line = toPlainLine(lines[place] ?? '');

	if (line.includes(REPLY_MARKER) || ORIGINAL_MAIL.test(line)) {
		return true;
	}

	if (UNDERSCORES.test(line)) {
		return isHeadStart(lines, place + 1);
	}

	if (WROTE_OPENING.test(line)) {
		const nextLine = toPlainLine(lines[place + 1] ?? '');

		return WROTE_CLOSING.test(line) || WROTE_CLOSING.test(nextLine);
	}

	return isHeadStart(lines, place);
};

// What was typed in a mail that came in, without the quote of an earlier mail under it. A mail without a quote, or one
// whose new text stands under the quote (nothing is left above it), is kept whole, so no typed words are lost.
export const cutQuotedReply = (text: string): string => {
	const lines = text.split('\n');
	const quoteStart = lines.findIndex((line, place) => isQuoteStart(lines, place));

	if (quoteStart === -1) {
		return text;
	}

	const typed = lines.slice(0, quoteStart).join('\n').trimEnd();

	return typed === '' ? text : typed;
};
