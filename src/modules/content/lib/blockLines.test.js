// Tests for the text that names an item of a list in the page editor (getItemLine in blockLines.ts): the list in a
// block's fields and the list of changes both name an item by it.

import { describe, expect, it } from 'vitest';

import type { BlockList } from '@/modules/content/lib/blockEditor';

import { getItemLine } from './blockLines';

const RULES: BlockList = {
	kind: 'list',
	path: 'rules',
	label: 'Regels',
	noun: ['regel', 'regels'],
	fields: [
		{ kind: 'image', path: 'photo', label: 'Foto' },
		{ kind: 'text', path: 'quote', label: 'Citaat', onlyFor: { path: 'variant', values: ['quote'] } },
		{ kind: 'text', path: 'title', label: 'Titel' },
		{ kind: 'textarea', path: 'text', label: 'Tekst' },
	],
};

describe('getItemLine', () => {
	it('names an item by its first text field with words, past any other kind of field', () => {
		expect(getItemLine(RULES, { photo: '/media/regel.webp', title: 'Wees aardig', text: 'Ook online.' })).toBe('Wees aardig');
	});

	it('skips an empty text field, and takes a text area', () => {
		expect(getItemLine(RULES, { title: '', text: 'Ook online.' })).toBe('Ook online.');
	});

	it('skips a field that does not show for the item', () => {
		expect(getItemLine(RULES, { quote: 'Verborgen', title: 'Wees aardig' })).toBe('Wees aardig');
		expect(getItemLine(RULES, { variant: 'quote', quote: 'Zichtbaar', title: 'Wees aardig' })).toBe('Zichtbaar');
	});

	it('is empty when no text field has words', () => {
		expect(getItemLine(RULES, { photo: '/media/regel.webp' })).toBe('');
	});

	it('takes the line path when the list names one, also when it is empty', () => {
		const byText = { ...RULES, linePath: 'text' };

		expect(getItemLine(byText, { title: 'Wees aardig', text: 'Ook online.' })).toBe('Ook online.');
		expect(getItemLine(byText, { title: 'Wees aardig' })).toBe('');
	});
});
