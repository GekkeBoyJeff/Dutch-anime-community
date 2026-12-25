// Tests for what stops "Ter goedkeuring" and the grey notes beside it (pageProblems.ts): the checks of one address,
// anchor or number that a field shows at once, the problems of a page's settings and of its blocks' fields, and the
// links of a menu bar or footer that lead nowhere.

import { describe, expect, it } from 'vitest';

import { BLOCKS } from '@/modules/content/lib/blockDefinitions';
import type { BlockField, NumberField } from '@/modules/content/lib/blockEditor';
import type { PageBlock, PageSettings } from '@/modules/content/lib/pageVersion';

import { findAddressProblem, findAnchorProblem, findDeadSiteLinks, findLinkToMovedPage, findNumberProblem, findProblems, findRequiredPaths } from './pageProblems';

// A kind of block of this test beside the real ones, so no answer here hangs on the fields a real block has.
BLOCKS.TestCards = {
	label: 'Kaarten',
	sections: [
		{
			title: 'Kop',
			fields: [
				{ kind: 'text', path: 'heading.title', label: 'Titel', max: 20 },
				{ kind: 'textarea', path: 'heading.text', label: 'Tekst', max: 30 },
				{ kind: 'link', path: 'heading.action', label: 'Knop', max: 10 },
				{ kind: 'text', path: 'quote', label: 'Citaat', max: 5, onlyFor: { path: 'variant', values: ['quote'] } },
			],
		},
		{
			title: 'Inhoud',
			fields: [
				{ kind: 'number', path: 'count', label: 'Aantal', min: 1, max: 9 },
				{ kind: 'address', path: 'url', label: 'Adres' },
				{ kind: 'image', path: 'media.src', label: 'Foto', altPath: 'media.alt' },
				{ kind: 'lines', path: 'facts', label: 'Feiten', noun: ['feit', 'feiten'], max: 10 },
				{
					kind: 'list',
					path: 'cards',
					label: 'Kaarten',
					noun: ['kaart', 'kaarten'],
					maxItems: 2,
					fields: [
						{ kind: 'text', path: 'title', label: 'Titel', max: 10 },
						{
							kind: 'list',
							path: 'tags',
							label: 'Labels',
							noun: ['label', 'labels'],
							fields: [{ kind: 'text', path: 'value', label: 'Woord', max: 5 }],
						},
						{ kind: 'lines', path: 'facts', label: 'Feiten', noun: ['feit', 'feiten'], max: 10 },
					],
				},
			],
		},
		{
			title: 'Evenement',
			onlyFor: { path: 'variant', values: ['event'] },
			fields: [
				{ kind: 'event', path: 'event', label: 'Evenement' },
				{ kind: 'anchor', path: 'anchor', label: 'Anker', isRequired: true },
			],
		},
		{ title: 'Vlak', fields: [{ kind: 'colorset', path: 'colorset' }] },
	],
};

const SETTINGS: PageSettings = {
	title: 'Over DAC',
	path: '/over-dac',
	description: 'Wie we zijn.',
	shareImagePath: '',
	isVisible: true,
	activeMenuUrl: '',
};

const buildCards = (id: string, props: PageBlock['props']): PageBlock => ({ id, block: 'TestCards', props });

// A block without fields: one the editor does not know, which the problems name by its kind.
const buildNote = (id: string, props: PageBlock['props'], hidden?: boolean): PageBlock => ({ id, block: 'Noot', props, hidden });

// The problems of these blocks on a page whose settings are fine, as key, title and detail.
const listProblems = (blocks: PageBlock[]) => findProblems(blocks, SETTINGS, []).map((problem) => [problem.key, problem.title, problem.detail]);

describe('findAddressProblem', () => {
	it.each(['', '/agenda', '#faq', 'https://discord.gg/dac', 'HTTP://dutchanimecommunity.nl', 'mailto:contact@dutchanimecommunity.nl'])('takes %j', (address) => {
		expect(findAddressProblem(address)).toBeUndefined();
	});

	it.each([
		['javascript:alert(1)', 'Begin met https://, /, # of mailto:.'],
		['agenda', 'Begin met https://, /, # of mailto:.'],
		['/over dac', 'Een adres heeft geen spaties.'],
		['mailto:contact', 'Na mailto: komt een e-mailadres, zoals mailto:contact@dutchanimecommunity.nl.'],
		['mailto:contact@dac.n', 'Na mailto: komt een e-mailadres, zoals mailto:contact@dutchanimecommunity.nl.'],
		['MAILTO:contact', 'Na mailto: komt een e-mailadres, zoals mailto:contact@dutchanimecommunity.nl.'],
		['https://discord', 'Na https:// komt de naam van een site, zoals discord.gg.'],
		['HTTPS://discord', 'Na https:// komt de naam van een site, zoals discord.gg.'],
		['https://', 'Dit is geen geldig webadres.'],
	])('refuses %j', (address, problem) => {
		expect(findAddressProblem(address)).toBe(problem);
	});
});

describe('findAnchorProblem', () => {
	it('asks for an anchor only where one is needed', () => {
		expect(findAnchorProblem('')).toBeUndefined();
		expect(findAnchorProblem('', true)).toBe('Vul een anker in: een link naar dit deel heeft er een nodig.');
	});

	it('takes lower-case words with a dash between them, and nothing else', () => {
		expect(findAnchorProblem('logo-en-fotos')).toBeUndefined();

		for (const anchor of ['Logo', 'logo en fotos', '-logo', 'logo-', 'logo--fotos']) {
			expect(findAnchorProblem(anchor)).toBe('Alleen kleine letters, cijfers en streepjes ertussen, zoals logo-en-fotos.');
		}
	});
});

describe('findNumberProblem', () => {
	const COUNT: NumberField = { kind: 'number', path: 'count', label: 'Aantal', min: 1, max: 9 };

	it('takes nothing set, and the numbers from min to max', () => {
		expect(findNumberProblem(COUNT, undefined)).toBeUndefined();
		expect(findNumberProblem(COUNT, 1)).toBeUndefined();
		expect(findNumberProblem(COUNT, 9)).toBeUndefined();
	});

	it('refuses a number outside the range, and a value that is no number', () => {
		expect(findNumberProblem(COUNT, 0)).toBe('Een getal van 1 tot 9.');
		expect(findNumberProblem(COUNT, 10)).toBe('Een getal van 1 tot 9.');
		expect(findNumberProblem(COUNT, '3')).toBe('Een getal van 1 tot 9.');
	});

	it('wants a whole number, unless it is in euros or its step is not whole', () => {
		expect(findNumberProblem(COUNT, 2.5)).toBe('Een heel getal, zonder komma.');
		expect(findNumberProblem({ ...COUNT, step: 2 }, 2.5)).toBe('Een heel getal, zonder komma.');
		expect(findNumberProblem({ ...COUNT, isEuros: true }, 2.5)).toBeUndefined();
		expect(findNumberProblem({ ...COUNT, step: 0.5 }, 2.5)).toBeUndefined();
	});
});

describe('findRequiredPaths', () => {
	const FIELDS: BlockField[] = [
		{ kind: 'image', path: 'photo', label: 'Foto', altPath: 'alt' },
		{ kind: 'image', path: 'logo', label: 'Logo' },
		{ kind: 'image', path: 'cover', label: 'Omslag', altPath: 'coverAlt', onlyFor: { path: 'variant', values: ['cover'] } },
		{ kind: 'text', path: 'title', label: 'Titel' },
	];

	it('asks for the description of a photo that is set and shows', () => {
		expect(findRequiredPaths(FIELDS, { photo: '/media/a.webp', logo: '/media/logo.webp', cover: '/media/b.webp', title: 'Wie we zijn' })).toEqual(['alt']);
		expect(findRequiredPaths(FIELDS, { variant: 'cover', cover: '/media/b.webp' })).toEqual(['coverAlt']);
		expect(findRequiredPaths(FIELDS, {})).toEqual([]);
	});
});

describe('findProblems', () => {
	it('finds nothing on a page whose settings and fields are fine', () => {
		const fine = buildCards('b1', {
			heading: { title: 'Twintig tekens, past', action: { value: 'Lees meer', url: '/agenda' } },
			count: 9,
			media: { src: '/media/a.webp', alt: 'Een groep' },
			facts: ['Gratis'],
			cards: [{ title: 'Kort' }, { title: 'Tien teken' }],
			colorset: 'light',
		});

		expect(findProblems([fine, buildCards('b2', { colorset: 'white' })], { ...SETTINGS, title: 'a'.repeat(40), description: 'a'.repeat(160) }, ['/agenda'])).toEqual([]);
	});

	it('stops on the address, the title and the description of the page', () => {
		expect(findProblems([], { ...SETTINGS, path: '/agenda', title: 'a'.repeat(41), description: 'a'.repeat(161) }, ['/agenda'])).toEqual([
			{ key: 'page-path', isBlocking: true, title: 'Het adres van de pagina kan zo niet', detail: 'Een andere pagina heeft dit adres al.' },
			{ key: 'page-title', isBlocking: true, title: 'De titel van de pagina is te lang', detail: '41 tekens, hooguit 40' },
			{ key: 'page-description', isBlocking: true, title: 'De beschrijving voor Google is te lang', detail: '161 tekens, hooguit 160' },
		]);
	});

	it('wants a title that is more than spaces', () => {
		expect(findProblems([], { ...SETTINGS, title: '  ' }, [])).toEqual([
			{ key: 'page-title', isBlocking: true, title: 'De pagina heeft geen titel', detail: '2 tekens, hooguit 40' },
		]);
	});

	it('names every field that is too long or wrong, in the block, its lines, its items and the items in those', () => {
		const block = buildCards('b1', {
			heading: {
				title: 'Een titel die te lang is',
				text: 'Een tekst van meer dan dertig tekens',
				action: { value: 'Lees er alles over', url: 'javascript:alert(1)' },
			},
			quote: 'Verborgen, dus niet te lang',
			count: 12,
			url: 'https://discord',
			media: { src: '/media/a.webp', alt: ' ' },
			facts: ['Gratis', ' ', 'Elke week op zaterdag'],
			cards: [
				{ title: 'Kort', facts: [' ', 'Elke week op zaterdag'] },
				{ title: 'Een veel te lange titel', tags: [{ value: 'ok' }, { value: 'te lang' }] },
				{ title: 'Derde' },
			],
		});

		expect(findProblems([block], SETTINGS, [])[0]).toEqual({
			key: 'b1-heading.title',
			isBlocking: true,
			title: 'De titel van Kaarten is te lang',
			detail: '24 tekens, hooguit 20',
			blockId: 'b1',
		});
		// What it says today: "De" before every name, also one that takes "het" (het aantal, het adres, het feit); a line
		// names its noun twice ("De feit 2 van feiten"); and "heeft" follows a list's plural name ("De kaarten … heeft").
		expect(listProblems([block])).toEqual([
			['b1-heading.title', 'De titel van Kaarten is te lang', '24 tekens, hooguit 20'],
			['b1-heading.text', 'De tekst van Kaarten is te lang', '36 tekens, hooguit 30'],
			['b1-heading.action-value', 'De knop van Kaarten is te lang', '18 tekens, hooguit 10'],
			['b1-heading.action-url', 'De knop van Kaarten gaat nergens heen', 'Begin met https://, /, # of mailto:.'],
			['b1-count', 'De aantal van Kaarten kan zo niet', 'Een getal van 1 tot 9.'],
			['b1-url', 'De adres van Kaarten gaat nergens heen', 'Na https:// komt de naam van een site, zoals discord.gg.'],
			['b1-media.src-alt', 'De foto van Kaarten heeft geen beschrijving', 'Moet, voor wie hem niet ziet'],
			['b1-facts-1', 'De feit 2 van feiten van Kaarten is leeg', 'Vul hem in of haal hem weg'],
			['b1-facts-2-long', 'De feit 3 van feiten van Kaarten is te lang', '21 tekens, hooguit 10'],
			['b1-cards-count', 'De kaarten van Kaarten heeft te veel kaarten', '3, hooguit 2'],
			['b1-cards-0-facts-0', 'Feit 1 van feiten bij kaart 1 in Kaarten is leeg', 'Vul hem in of haal hem weg'],
			['b1-cards-0-facts-1-long', 'Feit 2 van feiten bij kaart 1 in Kaarten is te lang', '21 tekens, hooguit 10'],
			['b1-cards-1-title', 'Titel bij kaart 2 in Kaarten is te lang', '23 tekens, hooguit 10'],
			['b1-cards-1-tags-1-value', 'Woord bij label 2 van kaart 2 in Kaarten is te lang', '7 tekens, hooguit 5'],
		]);
	});

	it('wants both the words and the address of a button', () => {
		expect(listProblems([
			buildCards('b1', { heading: { action: { value: 'Lees meer' } } }),
			buildCards('b2', { heading: { action: { url: '/agenda' } } }),
		])).toEqual([
			['b1-heading.action-empty', 'De knop van Kaarten heeft geen adres', 'Vul beide in, of maak beide leeg'],
			['b2-heading.action-empty', 'De knop van Kaarten heeft geen tekst', 'Vul beide in, of maak beide leeg'],
		]);
	});

	it('checks a group and a field only when they show', () => {
		// What it says today: "De anker" and "De citaat", where Dutch says "het".
		expect(listProblems([buildCards('b1', { variant: 'event', event: '' }), buildCards('b2', { variant: 'quote', quote: 'Te lang' })])).toEqual([
			['b1-event', 'Kaarten: nog geen evenement gekozen', 'Kies welk evenement erin staat'],
			['b1-anchor', 'De anker van Kaarten kan zo niet', 'Vul een anker in: een link naar dit deel heeft er een nodig.'],
			['b2-quote', 'De citaat van Kaarten is te lang', '7 tekens, hooguit 5'],
		]);
	});

	it('stops on two visible neighbours of one colour set, and notes a hidden block without checking it', () => {
		const problems = findProblems([
			buildCards('b1', { colorset: 'light' }),
			buildNote('b2', { colorset: 'dark' }, true),
			buildNote('b3', { colorset: 'light' }),
			buildCards('b4', { colorset: 'pink' }),
			buildCards('b5', { colorset: 'pink', count: 12 }),
			buildNote('b6', {}),
			{ ...buildCards('b7', { count: 12 }), hidden: true },
		], SETTINGS, []);

		expect(problems).toEqual([
			{ key: 'b1-colorset', isBlocking: true, title: 'Kaarten en Noot hebben hetzelfde vlak', detail: 'Twee keer Papier naast elkaar kan niet', blockId: 'b3' },
			{ key: 'b4-colorset', isBlocking: true, title: 'Kaarten en Kaarten hebben hetzelfde vlak', detail: 'Twee keer pink naast elkaar kan niet', blockId: 'b5' },
			{ key: 'b5-count', isBlocking: true, title: 'De aantal van Kaarten kan zo niet', detail: 'Een getal van 1 tot 9.', blockId: 'b5' },
			{ key: 'b2-hidden', isBlocking: false, title: 'Noot staat verborgen', detail: 'Mag; dan staat hij niet op de site', blockId: 'b2' },
			{ key: 'b7-hidden', isBlocking: false, title: 'Kaarten staat verborgen', detail: 'Mag; dan staat hij niet op de site', blockId: 'b7' },
		]);
	});
});

describe('findDeadSiteLinks', () => {
	it('notes a link to an address that could be a page but is none', () => {
		const urls = ['/agenda/', '/weg#boven', '/login', '/events/zomer', 'https://discord.gg/dac', '/Agenda'];
		const footer = buildNote('footer', { items: urls.map((url) => ({ url })) });

		// What it says today: a link with a capital (/Agenda) is passed over like an address of the code itself, though
		// no page can stand there.
		expect(findDeadSiteLinks([footer], ['/agenda'])).toEqual([{
			key: 'footer-link-/weg',
			isBlocking: false,
			title: 'Noot linkt naar /weg',
			detail: 'Daar staat geen pagina; een bezoeker komt op de melding dat de pagina niet bestaat',
			blockId: 'footer',
		}]);
	});
});

describe('findLinkToMovedPage', () => {
	const LINKS = ['/over-dac'];
	const MOVED = { ...SETTINGS, path: '/over' };

	it('notes a linked page that goes off the site or gets another address', () => {
		expect(findLinkToMovedPage(SETTINGS, { ...MOVED, isVisible: false }, LINKS)).toEqual([{
			key: 'page-linked-off',
			isBlocking: false,
			title: 'Het menu of de footer linkt naar deze pagina',
			detail: 'Gaat hij van de site, haal de link naar /over-dac dan weg uit de menubalk of footer',
		}]);
		expect(findLinkToMovedPage(SETTINGS, MOVED, LINKS)).toEqual([{
			key: 'page-linked-moved',
			isBlocking: false,
			title: 'Het menu of de footer linkt naar het oude adres',
			detail: 'Zet de link naar /over-dac in de menubalk of footer op /over',
		}]);
	});

	it('notes nothing for a page that stays, nobody links to, or was not on the site', () => {
		expect(findLinkToMovedPage(SETTINGS, SETTINGS, LINKS)).toEqual([]);
		expect(findLinkToMovedPage(SETTINGS, MOVED, ['/agenda'])).toEqual([]);
		expect(findLinkToMovedPage({ ...SETTINGS, isVisible: false }, MOVED, LINKS)).toEqual([]);
	});
});
