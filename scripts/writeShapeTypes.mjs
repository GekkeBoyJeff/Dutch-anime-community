// What: writes src/types/shapes.ts, the types of the shapes in src/materials, from the schema beside each shape
// (<Name>.schema.js): one `<Name>Props` per schema, so the type check of the data files knows what a loader may hand a
// shape. The file carries no explanation: the schema has it, and Storybook shows it. With --check it writes nothing and
// fails when the file is not what the schemas say, naming the command that writes it (npm run check runs that).
// How: Node loads every schema (a schema imports another with `@/…`, and a list from the plain file beside its
// component), and lays each beside the words of schemaWords.mjs: a mistake stops the script. Each type and kind then
// becomes the type schemaWords.mjs gives it. A schema with a title inside another (`{ ...buttonSchema, description }`)
// is named by that title, and a list that a schema takes from another schema by the prop of the shape that writes it.
// Use: node scripts/writeShapeTypes.mjs [--check]
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { resolveSourceImports } from './resolveSourceImports.mjs';
import { KINDS, listLeftOutAttributes, listSchemaMistakes, PLAIN_TYPES } from './schemaWords.mjs';

const FILE = 'src/types/shapes.ts';
const COMMAND = 'npm run shapes:types';
const SOURCE_FOLDER = resolve('src');
const MATERIALS_FOLDER = join(SOURCE_FOLDER, 'materials');
const isCheck = process.argv.includes('--check');

resolveSourceImports();

// Every schema, each after the schemas it imports, so the first shape that names a list at its top is the shape that
// writes it.
const schemaFiles = readdirSync(MATERIALS_FOLDER, { recursive: true }).filter((file) => file.endsWith('.schema.js')).sort();
const orderedFiles = [];
const seenFiles = new Set();
const addAfterItsImports = (file) => {
	if (seenFiles.has(file)) {
		return;
	}

	seenFiles.add(file);

	for (const [, imported] of readFileSync(join(MATERIALS_FOLDER, file), 'utf8').matchAll(/from '@\/materials\/([^']+\.schema)'/g)) {
		addAfterItsImports(`${imported}.js`);
	}

	orderedFiles.push(file);
};

schemaFiles.forEach(addAfterItsImports);

const shapes = [];
const mistakes = [];

for (const file of orderedFiles) {
	for (const schema of Object.values(await import(pathToFileURL(join(MATERIALS_FOLDER, file)).href))) {
		shapes.push(schema);
		mistakes.push(...listSchemaMistakes(schema, basename(file)));
	}
}

if (mistakes.length > 0) {
	console.error(`${FILE} cannot be written: a schema uses a word, a type or a kind that schemaWords.mjs does not know, or uses one wrongly (npm run shapes names each at its line):`);
	console.error(mistakes.map((mistake) => mistake.text).join('\n'));
	process.exit(1);
}

const quote = (value) => (typeof value === 'string' ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : String(value));
const keyOf = (name) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : quote(name));
const usesReact = new Set();
// The lists a shape writes at its top, each with the type that names it from there.
const listNames = new Map();

// The type a schema says, indented for its depth. `isTop` is the schema of the shape itself, which gets the full object
// and names the lists it writes at its top.
const typeOf = (schema, depth, isTop = false) => {
	if (!isTop && schema.title) {
		return `${schema.title}Props`;
	}

	if (schema.kind) {
		if (schema.kind === 'node') {
			usesReact.add('ReactNode');
		}

		return KINDS[schema.kind].type;
	}

	if (schema.enum) {
		return listNames.get(schema.enum) ?? schema.enum.map(quote).join(' | ');
	}

	if (schema.anyOf) {
		const options = schema.anyOf.map((option) => typeOf(option, depth));

		// One option that takes every value takes what the others take too.
		return options.includes('unknown') ? 'unknown' : options.join(' | ');
	}

	if (schema.type === 'array') {
		return `Array<${typeOf(schema.items, depth)}>`;
	}

	if (schema.type !== 'object') {
		return PLAIN_TYPES[schema.type].type;
	}

	const names = Object.keys(schema.properties ?? {});

	if (names.length === 0) {
		const rest = schema.additionalProperties;

		if (typeof rest === 'object') {
			return `Record<string, ${typeOf(rest, depth)}>`;
		}

		// true: any name with any value; false: no name at all.
		return rest ? 'Record<string, unknown>' : 'Record<string, never>';
	}

	const indent = '\t'.repeat(depth + 1);
	const fields = names.map((name) => {
		const prop = schema.properties[name];
		const isRequired = schema.required?.includes(name);
		const field = `${indent}${keyOf(name)}${isRequired ? '' : '?'}: ${typeOf(prop, depth + 1)};`;

		if (isTop && prop.enum && !listNames.has(prop.enum)) {
			listNames.set(prop.enum, isRequired ? `${schema.title}Props['${name}']` : `NonNullable<${schema.title}Props['${name}']>`);
		}

		return field;
	});
	const object = `{\n${fields.join('\n')}\n${'\t'.repeat(depth)}}`;

	if (!schema.takesHtmlAttributes) {
		return object;
	}

	usesReact.add(schema.takesHtmlAttributes);

	return `${object} & Omit<${schema.takesHtmlAttributes}<HTMLElement>, ${[...names, ...listLeftOutAttributes(schema)].map(quote).join(' | ')}>`;
};

const types = shapes.map((schema) => `export type ${schema.title}Props = ${typeOf(schema, 0, true)};`);
const header = [
	`// Written by scripts/writeShapeTypes.mjs from the schemas beside the shapes; ${COMMAND} writes it again. Not by hand:`,
	'// what a prop takes and what it means stand in the schema of its shape.',
];
const imports = usesReact.size > 0 ? [`import type { ${[...usesReact].sort().join(', ')} } from 'react';`, ''] : [];
const text = [...header, '', ...imports, ...types.toSorted(), ''].join('\n');

if (isCheck) {
	const current = existsSync(FILE) ? readFileSync(FILE, 'utf8') : '';

	if (current !== text) {
		console.error(`${FILE} is not what the schemas say: run ${COMMAND} and commit the file.`);
		process.exit(1);
	}

	console.log(`${FILE}: the types of ${shapes.length} shapes, as the schemas say.`);
} else {
	writeFileSync(FILE, text);
	console.log(`${FILE}: wrote the types of ${shapes.length} shapes.`);
}
