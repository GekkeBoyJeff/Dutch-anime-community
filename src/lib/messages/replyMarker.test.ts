// @vitest-environment jsdom
// Tests for cutQuotedReply and cutQuotedHtml: what is left of a mail in "Berichten" from the mail apps members use, in
// its text and in its HTML, with and without the reply line, and that a mail is kept whole whenever no quote is found or
// nothing is left above it, so no words a member typed are lost. The HTML cut reads the mail with the browser's
// DOMParser, which jsdom gives these tests.

import { describe, expect, it } from 'vitest';

import { cutQuotedHtml, cutQuotedReply, REPLY_MARKER } from './replyMarker';

describe('cutQuotedReply', () => {
	it('cuts an iPhone reply that quotes without quote marks, an invisible character in front', () => {
		const reply = 'Is dat zo\nVerstuurd vanaf mijn iPhone\n\nOp 14 dec 2026 om 16:01 heeft Dutch Anime Community <contact@example.org> het volgende geschreven:\n\n﻿ antwoord terug\n\nGroetjes,\nName';

		expect(cutQuotedReply(reply)).toBe('Is dat zo\nVerstuurd vanaf mijn iPhone');
	});

	it('cuts a reply at the reply line with the opening above it', () => {
		const reply = `Is dat zo\n\nOp 14 dec 2026 om 16:01 heeft Dutch Anime Community\n<contact@example.org> het volgende geschreven:\n\n> ${REPLY_MARKER}\n>\n> antwoord terug`;

		expect(cutQuotedReply(reply)).toBe('Is dat zo');
	});

	it('cuts at the reply line when the mail app wrote no opening', () => {
		const reply = `Prima\n\n${REPLY_MARKER}\n\nantwoord terug`;

		expect(cutQuotedReply(reply)).toBe('Prima');
	});

	it('cuts a Gmail quote', () => {
		const reply = 'Prima, tot dan!\n\nOn Mon, Dec 14, 2026 at 4:01 PM Dutch Anime Community <\ncontact@example.org> wrote:\n\n> antwoord terug';

		expect(cutQuotedReply(reply)).toBe('Prima, tot dan!');
	});

	it('cuts a Gmail quote in Dutch, which names the writer after "schreef", wrapped over two lines', () => {
		const reply = 'Prima, tot dan!\n\nOp ma 14 dec 2026 om 22:54 schreef Dutch Anime Community <\ncontact@example.org>:\n\n> antwoord terug';

		expect(cutQuotedReply(reply)).toBe('Prima, tot dan!');
	});

	it('cuts a Gmail quote in Dutch without a colon after the address, wrapped over two lines', () => {
		const reply = 'Prima, tot dan!\n\nOp ma 14 dec 2026 om 22:54 schreef Dutch Anime Community <\ncontact@example.org>\n\n> antwoord terug';

		expect(cutQuotedReply(reply)).toBe('Prima, tot dan!');
	});

	it('cuts a Gmail quote in Dutch on one line', () => {
		const reply = 'Prima, tot dan!\n\nOp ma 14 dec 2026 om 22:54 schreef Dutch Anime Community <contact@example.org>:\n\n> antwoord terug';

		expect(cutQuotedReply(reply)).toBe('Prima, tot dan!');
	});

	it('keeps a line that starts with "Op" and names "schreef" without ending a quote line', () => {
		const reply = 'Op het forum schreef iemand dat de stand groter wordt.\nKlopt dat?';

		expect(cutQuotedReply(reply)).toBe(reply);
	});

	it('cuts the head of an Outlook quote with the row of underscores above it', () => {
		const reply = 'Klinkt goed.\n\n________________________________\nVan: Dutch Anime Community <contact@example.org>\nVerzonden: maandag 14 december 2026 16:01\nAan: lid@example.com\nOnderwerp: Re: test\n\nantwoord terug';

		expect(cutQuotedReply(reply)).toBe('Klinkt goed.');
	});

	it('cuts at "-----Oorspronkelijk bericht-----"', () => {
		const reply = 'Klinkt goed.\n\n-----Oorspronkelijk bericht-----\nVan: Dutch Anime Community <contact@example.org>\n\nantwoord terug';

		expect(cutQuotedReply(reply)).toBe('Klinkt goed.');
	});

	it('keeps a line of the member that starts with "Op"', () => {
		const mail = 'Op zaterdag kom ik ook, en jij?\nVerstuurd vanaf mijn iPhone';

		expect(cutQuotedReply(mail)).toBe(mail);
	});

	it('keeps a signature with a row of underscores', () => {
		const mail = 'Tot zaterdag!\n\n________________________________\nSam, cosplayer';

		expect(cutQuotedReply(mail)).toBe(mail);
	});

	it('keeps a mail without a quote whole', () => {
		const mail = 'Hallo, een gewone mail\n\nMet groet';

		expect(cutQuotedReply(mail)).toBe(mail);
	});

	it('keeps a reply typed under the quote whole', () => {
		const reply = `${REPLY_MARKER}\n\nantwoord terug\n\nMijn antwoord onder de quote`;

		expect(cutQuotedReply(reply)).toBe(reply);
	});
});

describe('cutQuotedHtml', () => {
	it('cuts an Apple Mail quote with the opening in it', () => {
		const reply = '<div dir="ltr">Is dat zo</div><div dir="ltr"><br><blockquote type="cite">Op 14 dec 2026 om 16:01 heeft Dutch Anime Community &lt;contact@example.org&gt; het volgende geschreven:<br><br></blockquote></div><blockquote type="cite"><div dir="ltr">antwoord terug</div></blockquote>';

		expect(cutQuotedHtml(reply)).toBe('<div dir="ltr">Is dat zo</div>');
	});

	it('cuts an Apple Mail quote with the opening above it, wrapped over two lines', () => {
		const reply = '<div>Prima</div><div><br></div><div>Op 14 dec 2026 om 16:01 heeft Dutch Anime Community<br>&lt;contact@example.org&gt; het volgende geschreven:</div><blockquote type="cite"><div>antwoord terug</div></blockquote>';

		expect(cutQuotedHtml(reply)).toBe('<div>Prima</div>');
	});

	it('keeps a typed line that ends in a colon above an Apple Mail quote', () => {
		const reply = '<div>Prima, en verder nog dit om 14:00:</div><blockquote type="cite"><div>antwoord terug</div></blockquote>';

		expect(cutQuotedHtml(reply)).toBe('<div>Prima, en verder nog dit om 14:00:</div>');
	});

	it('cuts a Gmail quote with the line above it', () => {
		const reply = '<div dir="ltr">Prima, tot dan!</div><br><div class="gmail_quote"><div dir="ltr" class="gmail_attr">On Mon, Dec 14, 2026 at 4:01 PM Dutch Anime Community &lt;contact@example.org&gt; wrote:<br></div><blockquote class="gmail_quote">antwoord terug</blockquote></div>';

		expect(cutQuotedHtml(reply)).toBe('<div dir="ltr">Prima, tot dan!</div>');
	});

	it('cuts Outlook on the web at its head, keeping the signature', () => {
		const reply = '<div>Klinkt goed.</div><div id="Signature"><p>Sam</p></div><div id="appendonsend"></div><hr style="display:inline-block;width:98%"><div id="divRplyFwdMsg" dir="ltr"><b>Van:</b> Dutch Anime Community<br><b>Verzonden:</b> maandag 14 december 2026 16:01</div><div>antwoord terug</div>';

		expect(cutQuotedHtml(reply)).toBe('<div>Klinkt goed.</div><div id="Signature"><p>Sam</p></div>');
	});

	it('cuts Outlook on the desktop at its head under a line, with the white lines above it', () => {
		const reply = '<div class="WordSection1"><p class="MsoNormal">Klinkt goed.</p><p class="MsoNormal">&nbsp;</p><div style="border:none;border-top:solid #E1E1E1 1.0pt"><p class="MsoNormal"><b>Van:</b> Dutch Anime Community<br><b>Verzonden:</b> maandag 14 december 2026 16:01<br><b>Onderwerp:</b> Re: test</p></div><p class="MsoNormal">antwoord terug</p></div>';

		expect(cutQuotedHtml(reply)).toBe('<div class="WordSection1"><p class="MsoNormal">Klinkt goed.</p></div>');
	});

	it('cuts at the reply line when the mail app wrote nothing else above the quote', () => {
		const reply = `<p>Prima</p><p style="color:#8a8a8a">${REPLY_MARKER}</p><p>antwoord terug</p>`;

		expect(cutQuotedHtml(reply)).toBe('<p>Prima</p>');
	});

	it('keeps a signature table with an empty cell and its picture', () => {
		const mail = '<p>Tot zaterdag!</p><table><tbody><tr><td><img src="cid:logo@example.org" alt="Logo"></td><td></td></tr></tbody></table>';

		expect(cutQuotedHtml(mail)).toBe(mail);
	});

	it('keeps a mail without a quote whole', () => {
		const mail = '<p>Hallo, een gewone mail</p><p>Met groet</p>';

		expect(cutQuotedHtml(mail)).toBe(mail);
	});

	it('keeps a reply typed under the quote whole', () => {
		const reply = '<blockquote type="cite">antwoord terug</blockquote><div>Mijn antwoord onder de quote</div>';

		expect(cutQuotedHtml(reply)).toBe(reply);
	});
});
