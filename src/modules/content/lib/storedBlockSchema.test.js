// Tests for the schema of the props a block stores (storedBlockSchema.js): the props every block starts with fit the
// schema made from its own editor file, the schemas use only the words this test allows, a page's own menu bar and
// footer are laid beside theirs, and the build's check says how many it read, stops on a stored block that does not fit
// when its workflow sets STORED_VALUES to stop, only reports it otherwise, and in both cases writes it on the summary
// page of a run in GitHub.

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import { HOME_NAVIGATION } from '@/modules/content/contentStoryData';
import { BLOCKS } from '@/modules/content/lib/blockDefinitions';

import { buildStoredBlockSchema, checkStoredBlocks, findPropsWithoutField, findStoredBlockProblems, START_PROPS_WITHOUT_FIELD } from './storedBlockSchema';

// The words of JSON Schema the function may write, and the kinds `type` may name. jsonschema lets every value through
// a word or a kind it does not know ('requried', 'strng'), so a slip in the function would silently check nothing.
const ALLOWED_WORDS = ['type', 'properties', 'additionalProperties', 'items', 'enum'];
const ALLOWED_TYPES = ['object', 'array', 'string', 'number', 'boolean'];

// Every word and kind in a schema and the schemas inside it that this test does not allow, and every schema that would
// let any value through: one without a type or an enum, or an object without additionalProperties false.
const findUnknownWords = (schema, place) => {
	const found = [];

	for (const word of Object.keys(schema)) {
		if (!ALLOWED_WORDS.includes(word)) {
			found.push(`${place}: ${word}`);
		}
	}

	if (schema.type === undefined && schema.enum === undefined) {
		found.push(`${place}: no type or enum`);
	}

	if (schema.type !== undefined && !ALLOWED_TYPES.includes(String(schema.type))) {
		found.push(`${place}: type ${String(schema.type)}`);
	}

	// jsonschema refuses a prop that no field stores only when additionalProperties is exactly false.
	if (schema.type === 'object' && schema.additionalProperties !== false) {
		found.push(`${place}: additionalProperties ${JSON.stringify(schema.additionalProperties)}`);
	}

	for (const [name, propSchema] of Object.entries(schema.properties ?? {})) {
		found.push(...findUnknownWords(propSchema, `${place}.${name}`));
	}

	if (schema.items) {
		found.push(...findUnknownWords(schema.items, `${place}[]`));
	}

	return found;
};

// Every block as "Blok toevoegen" makes it, on one page. startProps are JSON, as a stored block's props.
const START_PAGE = {
	path: 'startProps',
	blocks: Object.entries(CONTENT_BLOCKS).map(([name, block]) => ({
		id: name,
		block: name,
		props: (block.editor.startProps ?? {}),
	})),
};

describe('buildStoredBlockSchema', () => {
	it('fits the props every block starts with', () => {
		expect(findStoredBlockProblems([START_PAGE])).toEqual([]);
	});

	it('lists exactly the props without a field that startProps hold', () => {
		const found = [];
		const listed = [];

		for (const [name, definition] of Object.entries(BLOCKS)) {
			if (CONTENT_BLOCKS[name]) {
				found.push(...findPropsWithoutField(definition, definition.startProps ?? {}).map((path) => `${name}: ${path}`));
				listed.push(...(START_PROPS_WITHOUT_FIELD[name] ?? []).map((path) => `${name}: ${path}`));
			}
		}

		expect(found.toSorted()).toEqual(listed.toSorted());
	});

	it('writes only the words and kinds this test allows', () => {
		const found = Object.entries(BLOCKS).flatMap(([name, definition]) => findUnknownWords(buildStoredBlockSchema(definition), name));

		expect(found).toEqual([]);
	});
});

describe('checkStoredBlocks', () => {
	// A page saved before a prop of FaqList was renamed, with a question whose words are a number, a colour set that is
	// gone, and a block the site no longer has.
	const OLD_PAGE = {
		path: '/vragen',
		blocks: [
			{
				id: 'faq',
				block: 'FaqList',
				props: {
					questions: [],
					items: [{ title: 7 }],
					colorset: 'green',
				},
			},
			{
				id: 'old',
				block: 'QuestionList',
				props: {},
			},
		],
	};
	const PROBLEMS = [
		'/vragen, block 1 "Vragen" (FaqList): questions ([]) is stored, but no field of this block holds it.',
		'/vragen, block 1 "Vragen" (FaqList): items[0].title holds 7, but its field keeps text.',
		'/vragen, block 1 "Vragen" (FaqList): colorset holds "green", which is not one of its field\'s choices (white, light, secondary, primary, yellow, dark).',
		'/vragen, block 2: "QuestionList" is not a content block, so the site leaves it out.',
	];

	// A footer as the page editor stores one: every field of Footer.editor.js filled in.
	const FOOTER = {
		brand: {
			title: 'Dutch Anime Community',
			src: '/media/dac-logo.svg',
		},
		about: 'De community voor anime in Nederland.',
		actions: [{ value: 'Steun DAC', url: '/steun-dac', variant: 'outline', icon: 'heart' }],
		socials: [{ value: 'Discord', url: 'https://discord.gg/dac', icon: 'discord' }],
		navColumns: [{ title: 'DAC', links: [{ value: 'Over DAC', url: '/over-dac' }] }],
		legalLinks: [{ value: 'Privacy', url: '/privacy' }],
	};

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	// Both variables the check reads, set every time, so that this test, run in GitHub's own checks, never takes those
	// of that run: STORED_VALUES, which a workflow sets on its build step, and GITHUB_STEP_SUMMARY, which GitHub sets.
	// The line with the counts that every build writes is kept out of the test's output.
	const stubBuild = (storedValues, summaryFile) => {
		vi.stubEnv('STORED_VALUES', storedValues);
		vi.stubEnv('GITHUB_STEP_SUMMARY', summaryFile);
		vi.spyOn(console, 'info').mockImplementation(() => undefined);
	};

	it('names the page, the block and the prop of each problem', () => {
		expect(findStoredBlockProblems([OLD_PAGE])).toEqual(PROBLEMS);
	});

	it('lays a page\'s own menu bar and footer beside their editor files', () => {
		const pages = [
			{
				path: '/',
				blocks: [],
				navigation: HOME_NAVIGATION,
				footer: FOOTER,
			},
			{
				path: '/oud',
				blocks: [],
				navigation: { ...HOME_NAVIGATION, logo: '/media/oud.svg' },
				footer: { ...FOOTER, about: ['twee', 'regels'], socials: [{ value: 'Discord', url: '/discord', icon: 'mastodon' }] },
			},
		];

		expect(findStoredBlockProblems(pages)).toEqual([
			'/oud, navigation "Menubalk" (Navigation): logo ("/media/oud.svg") is stored, but no field of this block holds it.',
			'/oud, footer "Footer" (Footer): about holds ["twee","regels"], but its field keeps text.',
			'/oud, footer "Footer" (Footer): socials[0].icon holds "mastodon", which is not one of its field\'s choices (discord, instagram, tiktok).',
		]);
	});

	it('says in the build\'s log how many stored values it read and how many do not fit', () => {
		stubBuild('report');
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		checkStoredBlocks([OLD_PAGE, { path: '/', blocks: [], navigation: HOME_NAVIGATION, footer: FOOTER }]);

		expect(console.info).toHaveBeenCalledWith('Laid 2 stored blocks and 2 menu bars and footers of 2 pages beside their editor files: 4 problems.');
	});

	it('stops the build when its workflow sets STORED_VALUES to stop', () => {
		stubBuild('stop');

		expect(() => checkStoredBlocks([OLD_PAGE])).toThrow(PROBLEMS.join('\n'));
	});

	it.each([
		['without STORED_VALUES', undefined],
		['with STORED_VALUES set to another value', 'report'],
	])('only reports it %s', (_build, storedValues) => {
		stubBuild(storedValues);
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		expect(() => checkStoredBlocks([OLD_PAGE])).not.toThrow();
		expect(warn).toHaveBeenCalledWith(expect.stringContaining(PROBLEMS.join('\n')));
	});

	it('writes the report on the summary page of a run in GitHub, when it stops and when it only reports', () => {
		const folder = mkdtempSync(path.join(tmpdir(), 'stored-blocks-'));
		const stopSummary = path.join(folder, 'stop.md');
		const reportSummary = path.join(folder, 'report.md');
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		stubBuild('stop', stopSummary);
		expect(() => checkStoredBlocks([OLD_PAGE])).toThrow();
		stubBuild(undefined, reportSummary);
		checkStoredBlocks([OLD_PAGE]);
		const summaries = [readFileSync(stopSummary, 'utf8'), readFileSync(reportSummary, 'utf8')];
		rmSync(folder, { recursive: true });

		expect(summaries).toEqual([expect.stringContaining(PROBLEMS.join('\n')), expect.stringContaining(PROBLEMS.join('\n'))]);
	});
});
