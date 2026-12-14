// Tests for cutQuotedReply: what is left of a mail in "Berichten" from the mail apps members use, with and without the
// reply line, and that a mail is kept whole whenever no quote is found, so no words a member typed are lost.

import { describe, expect, it } from 'vitest';

import { cutQuotedReply, REPLY_MARKER } from './replyMarker';

describe('cutQuotedReply', () => {
	it('cuts an iPhone reply that quotes without quote marks, an invisible character in front', () => {
		const reply = 'Is dat zo\nVerstuurd vanaf mijn iPhone\n\nOp 14 dec 2026 om 16:01 heeft Dutch Anime Community <contact@example.org> het volgende geschreven:\n\n﻿ antwoord terug\n\nGroetjes,\nJeffrey';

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
