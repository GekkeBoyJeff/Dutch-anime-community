// Tests for the list of changes from one version of a page to another (pageChanges.ts): the web developer approves a
// page by it, so every change must be in it, also one outside the editor's fields.

import { describe, expect, it } from 'vitest';

import { BLOCKS } from '@/modules/content/lib/blockDefinitions';
import type { PageBlock, PageContent, PageSettings } from '@/modules/content/lib/pageVersion';

import { findVersionChanges, groupChanges } from './pageChanges';
import type { PageChange } from './pageChanges';

// A kind of block of this test beside the real ones, so no answer here hangs on the fields a real block has.
BLOCKS.TestTimeline = {
	label: 'Tijdlijn',
	sections: [
		{
			title: 'Kop',
			fields: [
				{ kind: 'text', path: 'heading.title', label: 'Titel' },
				{ kind: 'link', path: 'heading.action', label: 'Knop' },
			],
		},
		{
			title: 'Instellingen',
			fields: [
				{ kind: 'number', path: 'count', label: 'Aantal', min: 0, max: 5000 },
				{ kind: 'toggle', path: 'isWide', label: 'Breed' },
				{ kind: 'toggle', path: 'hasDates', label: 'Datums', isOnByDefault: true },
				{
					kind: 'choice',
					path: 'variant',
					label: 'Vorm',
					items: [{ value: 'photo', label: 'Foto' }, { value: 'picture', label: 'Plaatje' }],
					defaultValue: 'photo',
				},
				{ kind: 'icon', path: 'icon', label: 'Icoon' },
				{ kind: 'lines', path: 'facts', label: 'Feiten', noun: ['feit', 'feiten'] },
			],
		},
		{
			title: 'Foto',
			fields: [
				{ kind: 'image', path: 'media', label: 'Foto', onlyFor: { path: 'variant', values: ['photo'], defaultValue: 'photo' } },
				{ kind: 'image', path: 'media', label: 'Plaatje', onlyFor: { path: 'variant', values: ['picture'] } },
			],
		},
		{
			title: 'Momenten',
			fields: [{
				kind: 'list',
				path: 'moments',
				label: 'Momenten',
				noun: ['moment', 'momenten'],
				fields: [
					{ kind: 'text', path: 'text', label: 'Tekst' },
					{ kind: 'list', path: 'people', label: 'Mensen', noun: ['persoon', 'mensen'], fields: [{ kind: 'text', path: 'name', label: 'Naam' }] },
				],
			}],
		},
		{ title: 'Vlak', fields: [{ kind: 'colorset', path: 'colorset' }] },
	],
};

const SETTINGS: PageSettings = {
	title: 'Over DAC',
	path: '/over-dac',
	description: '',
	shareImagePath: '',
	isVisible: true,
	activeMenuUrl: '/over',
};

const buildTimeline = (id: string, props: PageBlock['props'] = {}): PageBlock => ({ id, block: 'TestTimeline', props });

// A block without fields: one the editor does not know, which the list names by its kind.
const buildNote = (id: string): PageBlock => ({ id, block: 'Noot', props: {} });

const buildVersion = (blocks: PageBlock[], settings = SETTINGS): PageContent => ({ blocks, settings });

// The changes of one block from these props to those, as field, before and after.
const listFieldChanges = (before: PageBlock['props'], after: PageBlock['props']) => findVersionChanges(
	buildVersion([buildTimeline('b1', before)]),
	buildVersion([buildTimeline('b1', after)]),
).map((change) => [change.field, change.before, change.after]);

const OTHER = [undefined, undefined, 'Andere wijzigingen in dit blok'];

describe('findVersionChanges', () => {
	it('finds nothing in two equal versions', () => {
		const blocks = [buildTimeline('b1', { heading: { title: 'Wie we zijn' } }), buildNote('b2')];

		expect(findVersionChanges(buildVersion(blocks), buildVersion(structuredClone(blocks)))).toEqual([]);
	});

	it('names each setting of the page that changed, with what it was and is', () => {
		const after = { title: 'Over ons', path: '/over', description: 'Wie we zijn.', shareImagePath: 'media/deel/kaart.webp', isVisible: false, activeMenuUrl: '' };

		expect(findVersionChanges(buildVersion([]), buildVersion([], after))).toEqual([
			{ key: 'page-title', blockLabel: 'Pagina', kind: 'changed', field: 'Titel', before: 'Over DAC', after: 'Over ons' },
			{ key: 'page-path', blockLabel: 'Pagina', kind: 'changed', field: 'Adres', before: '/over-dac', after: '/over' },
			{ key: 'page-description', blockLabel: 'Pagina', kind: 'changed', field: 'Beschrijving', before: undefined, after: 'Wie we zijn.' },
			{ key: 'page-shareImagePath', blockLabel: 'Pagina', kind: 'changed', field: 'Deelbeeld', before: undefined, after: 'kaart.webp' },
			{ key: 'page-isVisible', blockLabel: 'Pagina', kind: 'changed', field: 'Op de site', before: 'Op de site', after: 'Niet op de site' },
			{ key: 'page-activeMenuUrl', blockLabel: 'Pagina', kind: 'changed', field: 'Actief in het menu', before: '/over', after: undefined },
		]);
	});

	it('names added, moved and removed blocks, and not the blocks an added one only shifts', () => {
		const a = buildTimeline('a', { heading: { title: 'Wie we zijn' } });
		const b = buildNote('b');
		const c = buildTimeline('c');
		const d = buildTimeline('d', { heading: { title: 'Oud blok' } });

		expect(findVersionChanges(buildVersion([a, b, c, d]), buildVersion([buildNote('n'), b, a, c, buildTimeline('n2', { heading: { title: 'Nieuw' } })]))).toEqual([
			{ key: 'n', blockId: 'n', blockLabel: 'Noot', kind: 'added', after: 'Erbij, bovenaan' },
			{ key: 'a-moved', blockId: 'a', blockLabel: 'Tijdlijn', blockTitle: 'Wie we zijn', kind: 'moved', before: 'plek 1', after: 'plek 3' },
			{ key: 'n2', blockId: 'n2', blockLabel: 'Tijdlijn', blockTitle: 'Nieuw', kind: 'added', after: 'Erbij, na Tijdlijn' },
			{ key: 'd', blockId: 'd', blockLabel: 'Tijdlijn', blockTitle: 'Oud blok', kind: 'removed' },
		]);
	});

	it('names only the block that went down when two blocks swap, also with a new block between them', () => {
		const a = buildNote('a');
		const b = buildNote('b');

		expect(findVersionChanges(buildVersion([a, b]), buildVersion([b, buildNote('n'), a])).map((change) => [change.key, change.before, change.after])).toEqual([
			['n', undefined, 'Erbij, na Noot'],
			['a-moved', 'plek 1', 'plek 3'],
		]);
	});

	it('names a block that was hidden or shown again', () => {
		const shown = buildTimeline('b1', { heading: { title: 'Wie we zijn' } });
		const hidden = { ...shown, hidden: true };

		expect(findVersionChanges(buildVersion([shown]), buildVersion([hidden]))).toEqual([{
			key: 'b1-hidden',
			blockId: 'b1',
			blockLabel: 'Tijdlijn',
			blockTitle: 'Wie we zijn',
			kind: 'hidden',
		}]);
		expect(findVersionChanges(buildVersion([hidden]), buildVersion([shown])).map((change) => change.kind)).toEqual(['shown']);
		expect(findVersionChanges(buildVersion([{ ...shown, hidden: false }]), buildVersion([shown]))).toEqual([]);
	});

	it('writes each kind of field as the editor shows it, a field under its group', () => {
		const changes = findVersionChanges(buildVersion([buildTimeline('b1', {
			heading: { title: 'Wie we zijn', action: { value: 'Lees', url: '/agenda' } },
			count: 4512,
			isWide: true,
			variant: 'photo',
			icon: 'star',
			facts: ['Gratis'],
			media: '/media/oud.webp',
			colorset: 'light',
		})]), buildVersion([buildTimeline('b1', {
			heading: { title: 'Wie we zijn', action: { value: 'Lees meer', url: '/nieuws' } },
			count: 1.5,
			hasDates: false,
			variant: 'picture',
			icon: '',
			facts: ['Gratis', 'Elke week'],
			media: '/media/nieuw/foto.webp',
			colorset: 'dark',
		})]));

		expect(changes[0]).toEqual({
			key: 'b1-heading.action',
			blockId: 'b1',
			blockLabel: 'Tijdlijn',
			blockTitle: 'Wie we zijn',
			kind: 'changed',
			field: 'Kop: knop',
			before: 'Lees → /agenda',
			after: 'Lees meer → /nieuws',
		});
		expect(changes.map((change) => [change.field, change.before, change.after])).toEqual([
			['Kop: knop', 'Lees → /agenda', 'Lees meer → /nieuws'],
			['Instellingen: aantal', '4.512', '1,5'],
			['Instellingen: breed', 'Aan', 'Uit'],
			['Instellingen: datums', 'Aan', 'Uit'],
			['Instellingen: vorm', 'Foto', 'Plaatje'],
			['Instellingen: icoon', 'star', undefined],
			['Instellingen: feiten', 'Gratis', 'Gratis · Elke week'],
			['Foto: plaatje', 'oud.webp', 'foto.webp'],
			['Vlak', 'Papier', 'Plum'],
		]);
	});

	it('writes what a field cannot show as nothing, and a choice not set as its default', () => {
		// What it says today for a button with only an address left: the arrow with nothing before it.
		expect(listFieldChanges({
			heading: { action: { value: 'Lees', url: '/agenda' } },
			count: 3,
			facts: ['Gratis'],
			media: '/media/oud.webp',
			colorset: 'light',
		}, {
			heading: { action: { url: '/agenda' } },
			count: 'drie',
			variant: 'video',
			facts: 'Gratis',
			colorset: 'pink',
		})).toEqual([
			['Kop: knop', 'Lees → /agenda', ' → /agenda'],
			['Instellingen: aantal', '3', undefined],
			['Instellingen: vorm', 'Foto', 'video'],
			['Instellingen: feiten', 'Gratis', undefined],
			['Foto', 'oud.webp', undefined],
			['Vlak', 'Papier', undefined],
		]);
	});

	it('counts the items of a list, with the names of new ones, or that items changed', () => {
		const first = { text: 'Eerste meetup' };
		const second = { text: 'Eerste con' };
		const heading = { title: 'Wie we zijn' };

		expect(findVersionChanges(
			buildVersion([buildTimeline('b1', { heading, moments: [first] })]),
			buildVersion([buildTimeline('b1', { heading, moments: [first, second] })]),
		)).toEqual([{
			key: 'b1-moments',
			blockId: 'b1',
			blockLabel: 'Tijdlijn',
			blockTitle: 'Wie we zijn',
			kind: 'changed',
			field: 'Momenten',
			before: '1 moment',
			after: '2 momenten · Eerste con erbij',
		}]);
		expect(listFieldChanges({ moments: [first, second] }, { moments: [second, first] })).toEqual([['Momenten', '2 momenten', '2 momenten · veranderd']]);
		expect(listFieldChanges({ moments: [first, second] }, { moments: [first] })).toEqual([['Momenten', '2 momenten', '1 moment']]);
		expect(listFieldChanges({}, { moments: [{}] })).toEqual([['Momenten', '0 momenten', '1 moment']]);
	});

	it('leaves out the objects a field makes or empties on its way', () => {
		expect(listFieldChanges({}, { heading: { title: 'Wie we zijn' } })).toEqual([['Kop: titel', undefined, 'Wie we zijn']]);
		expect(listFieldChanges({ heading: { title: 'Wie we zijn' } }, { heading: {} })).toEqual([['Kop: titel', 'Wie we zijn', undefined]]);
	});

	it('says so when anything else in a block changed: another prop, or more in an item than its fields', () => {
		const heading = { title: 'Wie we zijn' };

		expect(findVersionChanges(buildVersion([buildTimeline('b1', { heading })]), buildVersion([buildTimeline('b1', { heading, extra: 'x' })]))).toEqual([{
			key: 'b1-other',
			blockId: 'b1',
			blockLabel: 'Tijdlijn',
			blockTitle: 'Wie we zijn',
			kind: 'changed',
			after: 'Andere wijzigingen in dit blok',
		}]);
		expect(listFieldChanges({ heading }, { heading: { ...heading, note: 'x' } })).toEqual([OTHER]);
		expect(listFieldChanges({}, { heading: [] })).toEqual([OTHER]);
		expect(listFieldChanges({ moments: [{ text: 'A' }] }, { moments: [{ text: 'A', look: 'red' }] })).toEqual([['Momenten', '1 moment', '1 moment · veranderd'], OTHER]);
		expect(listFieldChanges({ moments: [{ people: [{ name: 'Noor' }] }] }, { moments: [{ people: [{ name: 'Noor', role: 'host' }] }] })).toEqual([
			['Momenten', '1 moment', '1 moment · veranderd'],
			OTHER,
		]);
	});

	it('does not call a copied item, or an item with a new id, another change', () => {
		const item = { id: '1', text: 'A', look: 'red' };

		expect(listFieldChanges({ moments: [item] }, { moments: [{ ...item, id: '2' }, { ...item, text: 'B' }] })).toEqual([['Momenten', '1 moment', '2 momenten · B erbij']]);
	});

	it('takes a block that became another kind of block as another change', () => {
		expect(findVersionChanges(buildVersion([buildTimeline('b1')]), buildVersion([buildNote('b1')]))).toEqual([
			{ key: 'b1-other', blockId: 'b1', blockLabel: 'Noot', kind: 'changed', after: 'Andere wijzigingen in dit blok' },
		]);
	});

	it('compares a page\'s own menu bar on top and its own footer below the blocks', () => {
		const changes = findVersionChanges(buildVersion([buildTimeline('b1')]), { ...buildVersion([buildTimeline('b1')]), navigation: {}, footer: {} });

		expect(changes.map((change) => [change.key, change.kind, change.after])).toEqual([
			['navigation', 'added', 'Erbij, bovenaan'],
			['footer', 'added', 'Erbij, na Tijdlijn'],
		]);
	});
});

describe('groupChanges', () => {
	it('groups the changes per block in the order each first comes, a removed block without a way to go to it', () => {
		const titleChange: PageChange = { key: 'page-title', blockLabel: 'Pagina', kind: 'changed' };
		const moved: PageChange = { key: 'b1-moved', blockId: 'b1', blockLabel: 'Tijdlijn', blockTitle: 'Wie we zijn', kind: 'moved' };
		const pathChange: PageChange = { ...titleChange, key: 'page-path' };
		const removed: PageChange = { key: 'b2', blockId: 'b2', blockLabel: 'Noot', kind: 'removed' };
		const countChange: PageChange = { ...moved, key: 'b1-count', kind: 'changed' };

		expect(groupChanges([titleChange, moved, pathChange, removed, countChange])).toEqual([
			{ key: 'page', label: 'Pagina', changes: [titleChange, pathChange] },
			{ key: 'b1', blockId: 'b1', label: 'Tijdlijn', title: 'Wie we zijn', changes: [moved, countChange] },
			{ key: 'b2', label: 'Noot', changes: [removed] },
		]);
		expect(groupChanges([])).toEqual([]);
	});
});
