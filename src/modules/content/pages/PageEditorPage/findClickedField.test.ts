// Tests for finding the field that holds what was clicked in the page preview (findClickedField.ts): a photo by its
// address, a text by its words, written as the site shows them.

import { describe, expect, it } from 'vitest';

import { BLOCKS } from '@/modules/content/lib/blockDefinitions';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

import { findClickedField } from './findClickedField';

// A kind of block of this test beside the real ones, so no answer here hangs on the fields a real block has.
BLOCKS.TestMoments = {
	label: 'Momenten',
	sections: [
		{
			title: 'Kop',
			fields: [
				{ kind: 'text', path: 'title', label: 'Titel' },
				{ kind: 'textarea', path: 'text', label: 'Tekst' },
				{ kind: 'image', path: 'media.src', label: 'Foto' },
				{ kind: 'link', path: 'action', label: 'Knop' },
			],
		},
		{
			title: 'Momenten',
			fields: [
				{ kind: 'lines', path: 'facts', label: 'Feiten', noun: ['feit', 'feiten'] },
				{
					kind: 'list',
					path: 'moments',
					label: 'Momenten',
					noun: ['moment', 'momenten'],
					fields: [
						{ kind: 'text', path: 'text', label: 'Tekst' },
						{ kind: 'image', path: 'photo', label: 'Foto' },
					],
				},
			],
		},
	],
};

const buildBlock = (props: PageBlock['props']): PageBlock => ({ id: 'b1', block: 'TestMoments', props });

describe('findClickedField', () => {
	it('finds a photo by the end of its address, also when the browser wrote it out', () => {
		const block = buildBlock({ media: { src: '/media/foto groep.webp' }, moments: [{ text: 'Eerste meetup' }, { photo: '/media/moment.webp' }] });

		expect(findClickedField(block, { src: 'https://dutchanimecommunity.nl/media/foto%20groep.webp' })).toBe('media.src');
		expect(findClickedField(block, { src: 'https://dutchanimecommunity.nl/media/moment.webp' })).toBe('moments.1.photo');
	});

	it('finds a photo only among the photos that are set', () => {
		const block = buildBlock({ title: 'logo.webp' });

		expect(findClickedField(block, { src: '/media/logo.webp' })).toBeUndefined();
	});

	it('finds a whole text without its capitals and line breaks', () => {
		const block = buildBlock({ title: 'Anime is leuker<br>met z\'n allen.', text: 'Elke week\nin   Utrecht.' });

		expect(findClickedField(block, { text: 'ANIME IS LEUKER MET Z\'N ALLEN.' })).toBe('title');
		expect(findClickedField(block, { text: ' Elke week in Utrecht. ' })).toBe('text');
	});

	it('finds the words of a button, a line of a list, and a text in an item', () => {
		const block = buildBlock({ action: { value: 'Help mee', url: '/help-mee' }, facts: ['Gratis', 'Elke week'], moments: [{ text: 'Eerste meetup' }] });

		expect(findClickedField(block, { text: 'Help mee' })).toBe('action');
		expect(findClickedField(block, { text: 'Elke week' })).toBe('facts.1');
		expect(findClickedField(block, { text: 'Eerste meetup' })).toBe('moments.0.text');
	});

	it('takes a field that is the whole text before an earlier one that holds it as a part', () => {
		const block = buildBlock({ text: 'Wees aardig. Ook online.', moments: [{ text: 'Wees aardig' }] });

		expect(findClickedField(block, { text: 'Wees aardig' })).toBe('moments.0.text');
		expect(findClickedField(block, { text: 'Ook online.' })).toBe('text');
	});

	it('finds nothing for no words, for words no field holds, and for a text that is a photo\'s address', () => {
		const block = buildBlock({ title: 'Wie we zijn', media: { src: '/media/groep.webp' } });

		expect(findClickedField(block, { text: '  ' })).toBeUndefined();
		expect(findClickedField(block, {})).toBeUndefined();
		expect(findClickedField(block, { text: 'Heroes Made in Asia' })).toBeUndefined();
		expect(findClickedField(block, { text: '/media/groep.webp' })).toBeUndefined();
	});

	it('finds nothing in lines or a list whose value is not a list, nor in a block the editor does not know', () => {
		expect(findClickedField(buildBlock({ facts: 'Gratis', moments: 'Eerste meetup' }), { text: 'Gratis' })).toBeUndefined();
		expect(findClickedField({ id: 'b2', block: 'Gone', props: { title: 'Wie we zijn' } }, { text: 'Wie we zijn' })).toBeUndefined();
	});
});
