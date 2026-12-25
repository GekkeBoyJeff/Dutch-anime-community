// Tests for reading and changing a value at a path in a block's props (blockValues.ts), which every field, the list of
// changes and the problems of the page editor go through, and for which fields and groups show.

import { describe, expect, it } from 'vitest';

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

import { copyWithValueAt, filterVisibleSections, getItemsAt, getTextValue, getValueAt, isShown } from './blockValues';

describe('getValueAt', () => {
	it('reads a value inside objects and lists', () => {
		expect(getValueAt({ heading: { title: 'Wie we zijn' } }, 'heading.title')).toBe('Wie we zijn');
		expect(getValueAt({ moments: [{ text: 'Eerste meetup' }] }, 'moments.0.text')).toBe('Eerste meetup');
	});

	it('gives undefined when something on the way is missing, empty or no object', () => {
		expect(getValueAt({}, 'heading.title')).toBeUndefined();
		expect(getValueAt({ heading: null }, 'heading.title')).toBeUndefined();
		expect(getValueAt({ heading: 'Wie we zijn' }, 'heading.title')).toBeUndefined();
		expect(getValueAt(undefined, 'title')).toBeUndefined();
	});
});

describe('copyWithValueAt', () => {
	it('changes the copy and leaves the props as they were', () => {
		const props = { heading: { title: 'Oud', text: 'Blijft' } };

		expect(copyWithValueAt(props, 'heading.title', 'Nieuw')).toEqual({ heading: { title: 'Nieuw', text: 'Blijft' } });
		expect(props).toEqual({ heading: { title: 'Oud', text: 'Blijft' } });
	});

	it('makes the objects on the way, and a list where the next key is a number', () => {
		expect(copyWithValueAt({}, 'heading.title', 'Nieuw')).toEqual({ heading: { title: 'Nieuw' } });
		expect(copyWithValueAt({}, 'moments.0.text', 'Eerste')).toEqual({ moments: [{ text: 'Eerste' }] });
	});

	it('puts an object in place of empty or plain text on the way', () => {
		expect(copyWithValueAt({ heading: null }, 'heading.title', 'Nieuw')).toEqual({ heading: { title: 'Nieuw' } });
		expect(copyWithValueAt({ heading: 'Los' }, 'heading.title', 'Nieuw')).toEqual({ heading: { title: 'Nieuw' } });
	});

	it('takes the value out for undefined, so an emptied field is not set', () => {
		expect(copyWithValueAt({ heading: { title: 'Oud', text: 'Blijft' } }, 'heading.title', undefined)).toStrictEqual({ heading: { text: 'Blijft' } });
		expect(copyWithValueAt({ title: 'Oud' }, 'title', undefined)).toStrictEqual({});
	});
});

describe('getTextValue and getItemsAt', () => {
	it('gives text and lists, and empty for anything else', () => {
		expect(getTextValue('Wees aardig')).toBe('Wees aardig');
		expect(getTextValue(4)).toBe('');
		expect(getTextValue(undefined)).toBe('');
		expect(getItemsAt({ items: ['een'] }, 'items')).toEqual(['een']);
		expect(getItemsAt({ items: 'een' }, 'items')).toEqual([]);
		expect(getItemsAt({}, 'items')).toEqual([]);
	});
});

describe('isShown', () => {
	const ONLY_FOR_PHOTO = { path: 'variant', values: ['photo'] };

	it('shows a field without a condition, and one whose value is among its values', () => {
		expect(isShown(undefined, {})).toBe(true);
		expect(isShown(ONLY_FOR_PHOTO, { variant: 'photo' })).toBe(true);
		expect(isShown(ONLY_FOR_PHOTO, { variant: 'text' })).toBe(false);
		expect(isShown(ONLY_FOR_PHOTO, {})).toBe(false);
	});

	it('counts a value that is not set, or no text, as the default', () => {
		const photoByDefault = { ...ONLY_FOR_PHOTO, defaultValue: 'photo' };

		expect(isShown(photoByDefault, {})).toBe(true);
		expect(isShown(photoByDefault, { variant: 3 })).toBe(true);
		expect(isShown(photoByDefault, { variant: 'text' })).toBe(false);
	});
});

describe('filterVisibleSections', () => {
	const ONLY_FOR_QUOTE = { path: 'variant', values: ['quote'] };
	const DEFINITION: BlockEditor = {
		label: 'Test',
		sections: [
			{ title: 'Uit Evenementen', fields: [] },
			{ title: 'Foto', onlyFor: { path: 'variant', values: ['photo'] }, fields: [{ kind: 'image', path: 'photo', label: 'Foto' }] },
			{ title: 'Tekst', fields: [{ kind: 'text', path: 'quote', label: 'Citaat', onlyFor: ONLY_FOR_QUOTE }] },
			{
				title: 'Kop',
				fields: [
					{ kind: 'text', path: 'note', label: 'Noot', onlyFor: ONLY_FOR_QUOTE },
					{ kind: 'text', path: 'title', label: 'Titel' },
				],
			},
		],
	};

	const listSectionTitles = (props: unknown) => filterVisibleSections(DEFINITION, props).map((section) => section.title);

	it('keeps a group with only a line, and a group with one field that shows', () => {
		expect(listSectionTitles({})).toEqual(['Uit Evenementen', 'Kop']);
	});

	it('shows a group and a field only for their values', () => {
		expect(listSectionTitles({ variant: 'photo' })).toEqual(['Uit Evenementen', 'Foto', 'Kop']);
		expect(listSectionTitles({ variant: 'quote' })).toEqual(['Uit Evenementen', 'Tekst', 'Kop']);
	});
});
