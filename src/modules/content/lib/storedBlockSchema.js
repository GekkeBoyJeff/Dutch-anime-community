// What: the JSON Schema of the props a content block stores, made from its editor file, and the check that lays every
// stored block of the site's pages beside it while the site is built, and a page's own menu bar and footer beside
// theirs.
// Why: a page saved before a prop was renamed still holds the old prop, and no check of the code sees stored pages. The
// editor file already says which props a block stores and of what kind, so no schema is written by hand.
// Use: const schema = buildStoredBlockSchema(BLOCKS.FaqList); checkStoredBlocks(pages);

import { appendFileSync } from 'node:fs';

import { validate } from 'jsonschema';

import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import { BLOCKS, getAllFields } from '@/modules/content/lib/blockDefinitions';
import { SECTION_COLORSETS } from '@/modules/content/lib/blockEditor';
import { toPartBlock } from '@/modules/content/lib/pageVersion';

// Props that the startProps of these blocks hold and the site uses, but that no field of their editor file holds, by
// block, with every item of a list as []. Some may be technique that rule 2 of content-blocks.md leaves without a field
// (a form field's name, a name for a database value); others are something a visitor sees, which that rule gives a
// field. Until the owner decides each one, the check passes them. The test fails when startProps hold one more or one
// fewer.
export const START_PROPS_WITHOUT_FIELD = {
	CardGrid: ['items[].icon'],
	ContactForm: ['form.fields[].kind', 'form.fields[].name', 'form.fields[].required', 'form.fields[].maxLength', 'form.fields[].isWide', 'form.fields[].items[].value'],
	Hero: ['actions[].target'],
	MemberCardFan: ['items[].rank', 'items[].rankLabel'],
	PhotoTimeline: ['items[].placeholder'],
	PostOverview: ['filters[].kind'],
	QuestionChat: ['media.alt'],
	QuoteSwiper: ['note.action.target'],
	SupporterList: ['legend[].kind'],
};

// The same, for props that no startProps hold but that pages stored in the test project do, and that the site uses as
// well. The check passes them too, until the owner decides each one.
const STORED_PROPS_WITHOUT_FIELD = {
	CardGrid: ['items[].action.target'],
	MediaGrid: ['items[].placeholder', 'notes[].icon'],
	MediaText: ['actions[].target'],
	PhotoCardGrid: ['items[].placeholder'],
};

// What a kind of value is called in a problem.
const KIND_NAMES = {
	string: 'text',
	number: 'a number',
	boolean: 'on or off',
	array: 'a list',
	object: 'a group of values',
};

// The schema of an object that may hold only the props placed in it, with the schemas of its props by name.
const createObjectSchema = () => ({
	type: 'object',
	additionalProperties: false,
	properties: {},
});

// Puts a schema at a field's path: 'heading.title' is the prop title of the object heading.
const placeAtPath = (objectSchema, path, schema) => {
	let holder = objectSchema;

	for (const key of path.split('.').slice(0, -1)) {
		holder.properties[key] ??= createObjectSchema();
		holder = holder.properties[key];
	}

	holder.properties[path.slice(path.lastIndexOf('.') + 1)] = schema;
};

// The object that these fields fill. A photo with a description (altPath) stores that description too.
const buildObjectSchema = (fields) => {
	const objectSchema = createObjectSchema();

	for (const blockField of fields) {
		placeAtPath(objectSchema, blockField.path, buildFieldSchema(blockField));

		if (blockField.kind === 'image' && blockField.altPath) {
			placeAtPath(objectSchema, blockField.altPath, { type: 'string' });
		}
	}

	return objectSchema;
};

// What one field stores at its path (the kinds are in blockEditor.js).
const buildFieldSchema = (blockField) => {
	switch (blockField.kind) {
		case 'text':
		case 'textarea':
		case 'address':
		case 'anchor':
		case 'event':
		case 'image':
		case 'focus':
		case 'icon':
			return { type: 'string' };
		case 'number':
			return { type: 'number' };
		case 'toggle':
			return { type: 'boolean' };
		case 'choice':
			// A choice among the items of another list holds any of their values.
			return blockField.itemsPath ? { type: 'string' } : { enum: blockField.items.map((item) => item.value) };
		case 'colorset':
			return { enum: SECTION_COLORSETS };
		case 'link':
			// Its words and address, and the look and icon that the field keeps as they are (the kind link in
			// blockEditor.js).
			return {
				type: 'object',
				additionalProperties: false,
				properties: {
					value: { type: 'string' },
					url: { type: 'string' },
					variant: { type: 'string' },
					icon: { type: 'string' },
				},
			};
		case 'lines':
			return {
				type: 'array',
				items: { type: 'string' },
			};
		case 'list': {
			const itemSchema = buildObjectSchema(blockField.fields);

			// An item may hold an id, which the site uses as its key and the editor renews on a copy (BlockListField.jsx).
			itemSchema.properties.id ??= { type: 'string' };

			return {
				type: 'array',
				items: itemSchema,
			};
		}
	}
};

// The schema of the props a block stores, from its definition in blockDefinitions.js: the fields of its editor file
// and the group "Vlak" that every content block has. A prop no field stores is not allowed.
export const buildStoredBlockSchema = (definition) => buildObjectSchema(getAllFields(definition));

// Where in a block's props a problem is: jsonschema's place without its 'instance' ('items[0].title'), and for a prop
// that no field holds, that prop in its object ('items[0].icon').
const getPropPath = (error) => {
	const path = error.property.replace(/^instance\.?/, '');

	if (error.name !== 'additionalProperties') {
		return path;
	}

	return path ? `${path}.${String(error.argument)}` : String(error.argument);
};

// The place of a prop that no field holds with every item of a list as [], as the lists above name it: 'items[].icon'.
const getListedPropPath = (error) => getPropPath(error).replace(/\[\d+\]/g, '[]');

// The props in a block's props that no field of its editor file holds, each once, as the lists above name them.
export const findPropsWithoutField = (definition, props) => {
	const paths = new Set();

	for (const error of validate(props, buildStoredBlockSchema(definition)).errors) {
		if (error.name === 'additionalProperties') {
			paths.add(getListedPropPath(error));
		}
	}

	return [...paths];
};

// Whether a problem is a prop that no field holds and that one of the lists above passes.
const isPassedProp = (blockName, error) => {
	if (error.name !== 'additionalProperties') {
		return false;
	}

	const path = getListedPropPath(error);

	return [START_PROPS_WITHOUT_FIELD, STORED_PROPS_WITHOUT_FIELD].some((list) => list[blockName]?.includes(path));
};

// A stored value as JSON, cut short, so a problem shows what is there.
const formatStoredValue = (value) => {
	const text = JSON.stringify(value) ?? 'nothing';

	return text.length > 40 ? `${text.slice(0, 40)}…` : text;
};

// One problem of a stored block in words, with the value that is there. The schemas use only type, enum and
// additionalProperties to refuse a value, so these are the three kinds of problem.
const formatSchemaError = (error) => {
	const path = getPropPath(error) || 'its props';

	if (error.name === 'additionalProperties') {
		return `${path} (${formatStoredValue(error.instance[String(error.argument)])}) is stored, but no field of this block holds it.`;
	}

	if (error.name === 'enum') {
		return `${path} holds ${formatStoredValue(error.instance)}, which is not one of its field's choices (${error.argument.join(', ')}).`;
	}

	return `${path} holds ${formatStoredValue(error.instance)}, but its field keeps ${KIND_NAMES[String(error.argument)]}.`;
};

// Every problem of the props of one stored block beside the schema from its editor file, one line each, with its place
// in front.
// place: where it stands, '/agenda, block 3'.
// block: what is stored, { block, props }.
const findBlockProblems = (place, block) => {
	const definition = BLOCKS[block.block];
	const problems = [];

	for (const error of validate(block.props, buildStoredBlockSchema(definition)).errors) {
		if (!isPassedProp(block.block, error)) {
			problems.push(`${place} "${definition.label}" (${block.block}): ${formatSchemaError(error)}`);
		}
	}

	return problems;
};

// Every problem of the stored blocks of these pages, and of the menu bar and footer a page holds of its own, one line
// each, with the page's address, the block's place and name in the page's list of blocks (or the column of the menu bar
// or footer), the prop and its value: '/agenda, block 3 "Vragen" (FaqList): questions ([]) is stored, …',
// '/, footer "Footer" (Footer): …'.
export const findStoredBlockProblems = (pages) => {
	const problems = [];

	for (const page of pages) {
		page.blocks.forEach((block, index) => {
			const place = `${page.path}, block ${index + 1}`;

			if (!CONTENT_BLOCKS[block.block] || !BLOCKS[block.block]) {
				problems.push(`${place}: "${block.block}" is not a content block, so the site leaves it out.`);
				return;
			}

			problems.push(...findBlockProblems(place, block));
		});

		// The menu bar and the footer are edited with the same fields as a block, so their editor files give their schemas
		// too.
		for (const part of ['navigation', 'footer']) {
			if (page[part]) {
				problems.push(...findBlockProblems(`${page.path}, ${part}`, toPartBlock(part, page[part])));
			}
		}
	}

	return problems;
};

// Lays the stored blocks, menu bars and footers of the site's pages beside their schemas while the site is built, says
// in the build's log how many it read, and reports each one that does not fit: in the build's log and, in GitHub, on
// the summary page of its run (GITHUB_STEP_SUMMARY names that file). Whether it stops is said by the workflow that runs
// the build, with STORED_VALUES on its build step (checks.yml, deploy-directadmin.yml): only the workflow knows whether
// the pages it reads are the ones this code will meet.
export const checkStoredBlocks = (pages) => {
	const problems = findStoredBlockProblems(pages);
	let blockCount = 0;
	let partCount = 0;

	for (const page of pages) {
		blockCount += page.blocks.length;
		partCount += [page.navigation, page.footer].filter(Boolean).length;
	}

	console.info(`Laid ${blockCount} stored blocks and ${partCount} menu bars and footers of ${pages.length} pages beside their editor files: ${problems.length} problems.`);

	if (problems.length === 0) {
		return;
	}

	const report = `${problems.length} problems in stored blocks, menu bars and footers that do not fit their editor file:\n${problems.join('\n')}`;

	if (process.env.GITHUB_STEP_SUMMARY) {
		appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`text\n${report}\n\`\`\`\n`);
	}

	if (process.env.STORED_VALUES === 'stop') {
		throw new Error(report);
	}

	console.warn(report);
};
