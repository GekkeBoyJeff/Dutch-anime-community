// Tests for the schema of the props a block stores (storedBlockSchema.ts): the props every block starts with fit the
// schema made from its own editor file, the schemas use only the words this test allows, and the build's check stops on
// a stored block that does not fit when its workflow sets STORED_BLOCKS to stop, only reports it otherwise, and in both
// cases writes it on the summary page of a run in GitHub.

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { Schema } from 'jsonschema';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import type { StoredPage } from '@/modules/content/data/livePage';
import type { PageBlock } from '@/modules/content/data/sitePages';
import { BLOCKS } from '@/modules/content/lib/blockDefinitions';

import { buildStoredBlockSchema, checkStoredBlocks, findPropsWithoutField, findStoredBlockProblems, START_PROPS_WITHOUT_FIELD } from './storedBlockSchema';

// The words of JSON Schema the function may write, and the kinds `type` may name. jsonschema lets every value through
// a word or a kind it does not know ('requried', 'strng'), so a slip in the function would silently check nothing.
const ALLOWED_WORDS = ['type', 'properties', 'additionalProperties', 'items', 'enum'];
const ALLOWED_TYPES = ['object', 'array', 'string', 'number', 'boolean'];

// Every word and kind in a schema and the schemas inside it that this test does not allow, and every schema that would
// let any value through: one without a type or an enum, or an object without additionalProperties false.
const findUnknownWords = (schema: Schema, place: string): string[] => {
	const found: string[] = [];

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
		found.push(...findUnknownWords(schema.items as Schema, `${place}[]`));
	}

	return found;
};

// Every block as "Blok toevoegen" makes it, on one page. startProps are JSON, as a stored block's props.
const START_PAGE: StoredPage = {
	path: 'startProps',
	blocks: Object.entries(CONTENT_BLOCKS).map(([name, block]) => ({
		id: name,
		block: name,
		props: (block.editor.startProps ?? {}) as PageBlock['props'],
	})),
};

describe('buildStoredBlockSchema', () => {
	it('fits the props every block starts with', () => {
		expect(findStoredBlockProblems([START_PAGE])).toEqual([]);
	});

	it('lists exactly the props without a field that startProps hold', () => {
		const found: string[] = [];
		const listed: string[] = [];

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
	const OLD_PAGE: StoredPage = {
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

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	// Both variables the check reads, set every time, so that this test, run in GitHub's own checks, never takes those
	// of that run: STORED_BLOCKS, which a workflow sets on its build step, and GITHUB_STEP_SUMMARY, which GitHub sets.
	const stubBuild = (storedBlocks: string | undefined, summaryFile?: string): void => {
		vi.stubEnv('STORED_BLOCKS', storedBlocks);
		vi.stubEnv('GITHUB_STEP_SUMMARY', summaryFile);
	};

	it('names the page, the block and the prop of each problem', () => {
		expect(findStoredBlockProblems([OLD_PAGE])).toEqual(PROBLEMS);
	});

	it('stops the build when its workflow sets STORED_BLOCKS to stop', () => {
		stubBuild('stop');

		expect(() => checkStoredBlocks([OLD_PAGE])).toThrow(PROBLEMS.join('\n'));
	});

	it.each<[string, string | undefined]>([
		['without STORED_BLOCKS', undefined],
		['with STORED_BLOCKS set to another value', 'report'],
	])('only reports it %s', (_build, storedBlocks) => {
		stubBuild(storedBlocks);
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
