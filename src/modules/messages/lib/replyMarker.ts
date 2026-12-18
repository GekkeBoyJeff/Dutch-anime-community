// What: the cut of a mail that came in to what was typed in it: everything from the quote of an earlier mail on goes,
// from its text (cutQuotedReply) and from its HTML (cutQuotedHtml).
// Why: a mail app sends a reply with the whole earlier mail quoted under it, and "Berichten" shows a conversation as a
// chat, without remnants of earlier answers. The whole mail stays stored; only its bubble is cut, so a mail that came
// in before this cut existed reads as a chat too. REPLY_MARKER is the line answers from "Berichten" opened with for a
// while, above which a reply was typed; a reply to such an answer is still cut there.
// Use: text: cutQuotedReply(mail.body), html: cutQuotedHtml(mail.html)

export const REPLY_MARKER = '##- Typ je antwoord boven deze regel -##';

// The line a mail app writes above a quote: "Op … het volgende geschreven:", "Op … schreef:" or, as Gmail writes it in
// Dutch, "Op … schreef Naam <adres>", with or without a colon after it (Dutch apps), or "On … wrote:" (English), on one
// line or wrapped over two. The lines it is tested on end without white space (toPlainLine), and the address has one
// "@" and a length an address can have, so a long line in a strange mail cannot keep the browser busy.
const WROTE_OPENING = /^(op|on)\s/i;
const WROTE_CLOSING = /((het volgende geschreven|wrote)\s*:|\bschreef\b.*:|\bschreef\b.*<\s?[^<>\s@]{1,64}@[^<>\s@]{1,255}>:?)$/i;

// The longest line that can be such a line, wrapped over two included; a longer one is text and is not tested.
const MAX_WROTE_LENGTH = 400;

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

	if (WROTE_OPENING.test(line) && line.length <= MAX_WROTE_LENGTH) {
		const nextLine = toPlainLine(lines[place + 1] ?? '');
		const wrappedLine = `${line} ${nextLine}`;

		return WROTE_CLOSING.test(line) || (wrappedLine.length <= MAX_WROTE_LENGTH && WROTE_CLOSING.test(wrappedLine));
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

// The elements a mail app puts a quote in, or the head above it: Apple Mail's quote, Gmail's quote and the line above
// it, and Outlook's head and the empty element it writes before the line above that head.
const QUOTE_SELECTOR = 'blockquote[type="cite"], .gmail_quote, .gmail_attr, #divRplyFwdMsg, #appendonsend';

// The elements a mail app writes a line or a paragraph in: the text of the HTML reads as lines from one to the next.
const LINE_TAGS = new Set(['P', 'DIV', 'LI', 'UL', 'OL', 'TABLE', 'TR', 'TD', 'TH', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'CENTER', 'PRE']);

// One line of the text of a mail's HTML, and the text node or <hr> it starts at.
type HtmlLine = {
	text: string;
	start: Node;
};

// The text of a mail's HTML as a mail app would quote it in a text: a line per paragraph, cell and <br>, each with the
// node it starts at. An <hr> reads as the row of underscores Outlook writes in a text above its head.
const readHtmlLines = (body: HTMLElement): HtmlLine[] => {
	const lines: HtmlLine[] = [];
	let line: HtmlLine | undefined;

	const endLine = () => {
		if (line) {
			lines.push(line);
		}

		line = undefined;
	};

	const readNode = (node: Node) => {
		if (node.nodeType === Node.TEXT_NODE) {
			const text = (node.textContent ?? '').replace(/\s+/g, ' ');

			if (line) {
				line.text += text;
			} else if (text.trim() !== '') {
				line = {
					text,
					start: node,
				};
			}

			return;
		}

		if (node.nodeName === 'BR') {
			endLine();
			return;
		}

		if (node.nodeName === 'HR') {
			endLine();
			lines.push({
				text: '_'.repeat(20),
				start: node,
			});
			return;
		}

		const isLineTag = LINE_TAGS.has(node.nodeName);

		if (isLineTag) {
			endLine();
		}

		node.childNodes.forEach(readNode);

		if (isLineTag) {
			endLine();
		}
	};

	readNode(body);
	endLine();

	return lines;
};

// Whether a node comes before another one in the mail; a node that holds the other comes before it.
const isBefore = (node: Node, other: Node): boolean => (node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

// Where the quote of an earlier mail starts in the HTML: the first of the elements a mail app puts a quote in and the
// first line that starts a quote by the rule of the text (isQuoteStart: the reply line, "Op … schreef:" or "On …
// wrote:", Outlook's head under an <hr> or a row of underscores). So the opening above an element, such as the line
// above Apple Mail's quote, goes with it.
const findQuoteStart = (body: HTMLElement): Node | undefined => {
	const lines = readHtmlLines(body);
	const texts = lines.map((line) => line.text);
	const quoteLine = lines.find((line, place) => isQuoteStart(texts, place));
	const quoteElement = body.querySelector(QUOTE_SELECTOR);

	if (!quoteElement || (quoteLine && isBefore(quoteLine.start, quoteElement))) {
		return quoteLine?.start;
	}

	return quoteElement;
};

// Whether a node shows nothing: blank text, a line break, or an element without text or a picture.
const isEmptyNode = (node: Node): boolean => {
	if (node.nodeName === 'IMG') {
		return false;
	}

	if (node.nodeName === 'BR' || node.nodeType === Node.TEXT_NODE) {
		return (node.textContent ?? '').trim() === '';
	}

	return node.nodeType !== Node.ELEMENT_NODE || ((node.textContent ?? '').trim() === '' && !(node as Element).querySelector('img'));
};

// Takes off what the cut leaves empty at the end of an element: the lines of white a mail app writes above a quote,
// and the emptied elements that held where the quote started (`cutPath`). Only those are looked into, so a cell left
// empty on purpose in a signature's table stays.
const removeEmptyEnd = (element: Node, cutPath: Set<Node>) => {
	let last = element.lastChild;

	while (last) {
		if (cutPath.has(last)) {
			removeEmptyEnd(last, cutPath);
		}

		if (!isEmptyNode(last)) {
			return;
		}

		const previous = last.previousSibling;

		last.remove();
		last = previous;
	}
};

// The elements around a node, up to the body of the mail.
const findAncestors = (node: Node): Set<Node> => {
	const ancestors = new Set<Node>();

	for (let parent = node.parentNode; parent && parent.nodeName !== 'BODY'; parent = parent.parentNode) {
		ancestors.add(parent);
	}

	return ancestors;
};

// What was typed in a mail's HTML, without the quote of an earlier mail under it: everything from where the quote
// starts (findQuoteStart) to the end of the mail goes, also what stands after the quote. Like cutQuotedReply, a mail
// without a quote, or one with nothing left above its quote, is kept whole, so no typed words are lost.
export const cutQuotedHtml = (html: string): string => {
	const mail = new DOMParser().parseFromString(html, 'text/html');
	const quoteStart = findQuoteStart(mail.body);

	if (!quoteStart || !mail.body.lastChild) {
		return html;
	}

	const cutPath = findAncestors(quoteStart);
	const quote = mail.createRange();

	quote.setStartBefore(quoteStart);
	quote.setEndAfter(mail.body.lastChild);
	quote.deleteContents();
	removeEmptyEnd(mail.body, cutPath);

	return mail.body.childNodes.length === 0 ? html : mail.body.innerHTML;
};
