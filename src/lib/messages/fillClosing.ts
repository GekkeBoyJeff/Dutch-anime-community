// What: turns a stored closing into what goes under an answer: the closing with the name of who answers in place of
// {name} (fillClosing), and a filled closing in short (summarizeClosing).
// Why: "Berichten › Afsluiting" (the preview, "Die van DAC"), the answer field (the closing in grey, and the one stored
// with the answer) and the bubble of a sent answer must fill and shorten a closing the same way.
// Use: const closing = fillClosing(closings.everyone, own.name);
// const short = summarizeClosing(closing);

import { toPlainText } from '@/lib/messages/toPlainText';

// The stand-in in a stored closing where the name of who answers goes: the chip "Naam" in the field.
export const CLOSING_NAME = '{name}';

// A name as text inside HTML: a name with < or & in it stays a name.
const escapeHtml = (text: string): string => text
	.replaceAll('&', '&amp;')
	.replaceAll('<', '&lt;')
	.replaceAll('>', '&gt;')
	.replaceAll('"', '&quot;');

// A stored closing with the name of who answers in place of {name}, as it is shown and as it goes out.
export const fillClosing = (body: string, name: string): string => body.replaceAll(CLOSING_NAME, escapeHtml(name));

// A filled closing in short, under a sent answer and beside "Die van DAC": its first line, then on a second line the
// next two, joined by " · " ("Groetjes," and "Yuki Tan · Dutch Anime Community").
export const summarizeClosing = (html: string): string => {
	const trimmedLines = toPlainText(html).split('\n').map((line) => line.trim());
	const [firstLine = '', ...nextLines] = trimmedLines.filter(Boolean);
	const secondLine = nextLines.slice(0, 2).join(' · ');

	return secondLine ? `${firstLine}\n${secondLine}` : firstLine;
};
