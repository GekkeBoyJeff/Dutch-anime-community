// What: compares two exports of the site (the out/ folder of `npm run build`) and says whether they are the same: per
// address the stylesheets in load order and their content, the HTML, and the page data React reads from it; and every
// other file of out/, the scripts by their code and the images by their bytes.
// Why: a change that only moves or renames code must leave the built site as it was. Two builds of the same code
// already differ in names and a time, so a plain diff cannot show that. This takes out what a build changes by itself,
// and only that, so what is left is a real difference.
// Use: node compareBuilds.mjs <before-out> <after-out> [--all]
//      Exit code 0: the same. 1: different, with the first differences per file (--all: every one). 2: wrong use.
//      What a build changes by itself, and so what this takes out: SKILL.md, "The built site". The reason for each is
//      beside the code that takes it out.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import ts from 'typescript';

const options = process.argv.slice(2);
const [beforeRoot, afterRoot] = options.filter((option) => !option.startsWith('--'));
const SHOWN = options.includes('--all') ? Infinity : 5;
const TEXT_EXTENSIONS = new Set(['.css', '.html', '.js', '.json', '.map', '.mjs', '.svg', '.txt', '.webmanifest', '.xml']);
// A reference from one row of React's page data to another: "$1f", "$L2a", "$@3", optionally with a path ("$5:props").
const ROW_REFERENCE = /^\$([L@QWKBFihRrXx]?)([0-9a-f]+)((?::.*)?)$/;
// The name of a file in _next/static/chunks or _next/static/media, wherever it is named: chunks/0m5b6lq068hbd.css.
const HASHED_NAME = /\b(chunks|media)\/([A-Za-z0-9._-]+)/g;

if (!beforeRoot || !afterRoot) {
	console.error('Use: node compareBuilds.mjs <before-out> <after-out> [--all]');
	process.exit(2);
}

const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);

const listFiles = (root) => {
	const files = [];
	const walk = (folder) => {
		for (const entry of readdirSync(path.join(root, folder), { withFileTypes: true })) {
			const file = path.posix.join(folder, entry.name);
			if (entry.isDirectory()) {
				walk(file);
			} else if (entry.isFile()) {
				files.push(file);
			}
		}
	};
	walk('');
	return files.sort();
};

const isPageData = (file, text) => file.endsWith('.txt') && /^[0-9a-f]*:/.test(text);

const firstDifferentRow = (before, after) => {
	const oldRows = before.split('\n');
	const nowRows = after.split('\n');
	const differing = oldRows.findIndex((row, index) => row !== nowRows[index]);
	const row = differing < 0 ? oldRows.length : differing;
	const difference = firstDifference(oldRows[row] ?? '', nowRows[row] ?? '');
	return `${oldRows.length} rows before, ${nowRows.length} after; row ${row}:\n      before ${difference.before}\n      after  ${difference.after}`;
};

// The first place two texts differ, with a little of what is around it on both sides.
const firstDifference = (before, after) => {
	let at = 0;
	while (at < before.length && at < after.length && before[at] === after[at]) {
		at++;
	}
	const around = (text) => JSON.stringify(text.slice(Math.max(0, at - 90), at + 150));
	return { at, before: around(before), after: around(after) };
};

// Turbopack's chunk: (globalThis.TURBOPACK||…).push([<script>, <id>, <factory>, <id>, <id>, <factory>, …]): every
// module is one or more numbers and the function that makes it. Returns undefined for any other script.
const readChunk = (text) => {
	if (!text.startsWith('(globalThis.TURBOPACK')) {
		return undefined;
	}
	const source = ts.createSourceFile('chunk.js', text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
	let list;
	const findList = (node) => {
		if (list) {
			return;
		}
		const isPush =
			ts.isCallExpression(node) &&
			ts.isPropertyAccessExpression(node.expression) &&
			node.expression.name.text === 'push' &&
			node.arguments.length === 1 &&
			ts.isArrayLiteralExpression(node.arguments[0]);
		if (isPush) {
			list = node.arguments[0];
		} else {
			ts.forEachChild(node, findList);
		}
	};
	findList(source);
	if (!list || list.elements.length < 2) {
		return undefined;
	}
	const modules = [];
	let ids = [];
	for (const element of list.elements.slice(1)) {
		if (ts.isNumericLiteral(element)) {
			ids.push(element.getText(source));
			continue;
		}
		modules.push({ ids, node: element, start: element.getStart(source), end: element.end });
		ids = [];
	}
	for (const chunkModule of modules) {
		chunkModule.text = text.slice(chunkModule.start, chunkModule.end);
	}
	const outside = `${text.slice(0, list.elements[1].getStart(source))}<modules>${text.slice(modules.at(-1)?.end ?? list.end)}`;
	return { source, modules, outside };
};

// Whether an identifier is the name of a property (kept as it is) rather than of a variable (which a minifier renames).
const isPropertyName = (node, parent) => {
	if (ts.isBindingElement(parent)) {
		return parent.propertyName === node;
	}
	const hasNameAsProperty =
		ts.isPropertyAccessExpression(parent) ||
		ts.isPropertyAssignment(parent) ||
		ts.isMethodDeclaration(parent) ||
		ts.isPropertyDeclaration(parent) ||
		ts.isGetAccessorDeclaration(parent) ||
		ts.isSetAccessorDeclaration(parent);
	return (hasNameAsProperty && parent.name === node) || ts.isShorthandPropertyAssignment(parent);
};

// What a build may write otherwise in the same code, with its place in the code (from offset):
// - a short name a minifier made: a variable of one or two letters, not a property, or a private field such as #t;
// - with moduleIds, the number of a module: a whole number given straight to a call (e.i(828376), e.s([…], 246675),
//   then(() => t(732009))) that is the number of a module of this build.
const findNames = (root, source, offset, moduleIds) => {
	const uses = [];
	const place = (node) => ({ start: node.getStart(source) - offset, end: node.end - offset });
	const visit = (node, parent) => {
		const isShortName =
			(ts.isIdentifier(node) && node.text.length <= 2 && parent && !isPropertyName(node, parent)) ||
			(ts.isPrivateIdentifier(node) && node.text.length <= 3);
		if (isShortName) {
			uses.push({ ...place(node), short: node.text });
		}
		if (moduleIds && ts.isCallExpression(node)) {
			for (const argument of node.arguments) {
				const digits = ts.isNumericLiteral(argument) ? argument.getText(source) : '';
				if (/^\d+$/.test(digits) && moduleIds.has(digits)) {
					uses.push({ ...place(argument), id: digits });
				}
			}
		}
		ts.forEachChild(node, (child) => visit(child, node));
	};
	visit(root, undefined);
	return uses.sort((first, second) => first.start - second.start);
};

// Code with every short name numbered in the order it first appears, and every module number replaced by what
// moduleName() gives for it.
const fillNames = (text, uses, moduleName) => {
	const numbers = new Map();
	let filled = '';
	let at = 0;
	for (const use of uses) {
		if (use.short && !numbers.has(use.short)) {
			numbers.set(use.short, `$${numbers.size}`);
		}
		filled += text.slice(at, use.start) + (use.short ? numbers.get(use.short) : moduleName(use.id));
		at = use.end;
	}
	return filled + text.slice(at);
};

const readBuild = (root) => {
	const files = listFiles(root);
	const bytes = (file) => readFileSync(path.join(root, file));
	const text = (file) => bytes(file).toString('utf8');
	const buildId = files.map((file) => file.match(/^_next\/static\/([^/]+)\/_buildManifest\.js$/)?.[1]).find(Boolean);
	// The built files by the name a page or another built file uses for them: chunks/0m5b6lq068hbd.css.
	const hashedNames = files.filter((file) => /^_next\/static\/(chunks|media)\/[^/]+$/.test(file)).map((file) => file.slice(13));
	const hashedNameSet = new Set(hashedNames);
	const chunkScripts = files.filter((file) => /^_next\/static\/chunks\/[^/]+\.js$/.test(file));
	const times = new Set(chunkScripts.flatMap((file) => [...text(file).matchAll(/"(1\d{12})"/g)].map((match) => match[1])));
	const buildTime = times.size === 1 ? [...times][0] : undefined;

	// The build id is a folder in _next/static/ and a value in every page. The build time is process.env.BUILD_TIME
	// (next.config.mjs): the only quoted 13-digit number in the chunks. The name of a file in _next/static/chunks or
	// media is a hash: it becomes what the file it names is, when labels holds that file, `chunks/<css 30ca171cc951>`;
	// otherwise only its kind, `chunks/<css>`.
	const clean = (value, labels = new Map()) => {
		let cleaned = buildId ? value.replaceAll(buildId, '<build-id>') : value;
		cleaned = buildTime ? cleaned.replaceAll(buildTime, '<build-time>') : cleaned;
		return cleaned.replace(HASHED_NAME, (match, folder, name) => {
			if (!hashedNameSet.has(match)) {
				return match;
			}
			const label = labels.get(match);
			return `${folder}/<${path.extname(name).slice(1)}${label ? ` ${label}` : ''}>`;
		});
	};

	// What a built file is, whatever its name: the hash of its content after cleaning, in which every name it holds is
	// already what that file is. So the fonts and other media first, by their bytes; then the stylesheets, which name
	// fonts; then the scripts, which name stylesheets and other scripts.
	const labelOf = new Map();
	for (const name of hashedNames.filter((name) => !['.css', '.js'].includes(path.extname(name)))) {
		labelOf.set(name, hash(bytes(`_next/static/${name}`)));
	}
	const mediaLabels = new Map(labelOf);
	const cssText = new Map();
	for (const name of hashedNames.filter((name) => name.endsWith('.css'))) {
		cssText.set(name, clean(text(`_next/static/${name}`), mediaLabels));
		labelOf.set(name, hash(cssText.get(name)));
	}
	const scriptLabels = new Map(labelOf);

	// Every module number of this build first: a module may name one from another chunk. A module that several chunks
	// need is in each of them, each time with other short names for its variables.
	const chunks = new Map(chunkScripts.map((file) => [file, readChunk(text(file))]));
	const modules = [...chunks.values()].filter(Boolean).flatMap((chunk) => chunk.modules);
	const copiesOfId = new Map();
	modules.forEach((chunkModule, index) => chunkModule.ids.forEach((id) => copiesOfId.set(id, [...(copiesOfId.get(id) ?? []), index])));
	for (const chunk of [...chunks.values()].filter(Boolean)) {
		for (const chunkModule of chunk.modules) {
			chunkModule.uses = findNames(chunkModule.node, chunk.source, chunkModule.start, copiesOfId);
			delete chunkModule.node;
		}
		delete chunk.source;
	}
	const fill = (chunkModule, moduleName) => clean(fillNames(chunkModule.text, chunkModule.uses, moduleName), scriptLabels);
	// Turbopack numbers a module after its path, so the number changes when its file moves, and the modules of a chunk
	// are sorted by it. The name of a module instead comes from the code of all its copies and, three levels deep, the
	// code of the modules it names.
	let nameOfId = new Map([...copiesOfId.keys()].map((id) => [id, '']));
	for (let round = 0; round < 3; round++) {
		const labels = modules.map((chunkModule) => hash(fill(chunkModule, (id) => `#${nameOfId.get(id) ?? '?'}`)));
		nameOfId = new Map(
			[...copiesOfId].map(([id, copies]) => [id, hash([...new Set(copies.map((copy) => labels[copy]))].sort().join())]),
		);
	}
	const moduleName = (id) => (nameOfId.has(id) ? `m:${nameOfId.get(id)}` : `m?${id}`);
	for (const chunkModule of modules) {
		chunkModule.filled = fillNames(chunkModule.text, chunkModule.uses, moduleName);
	}
	// A module's code with the names of the modules it imports, and of the files it names; and its own code alone (every
	// number as #).
	const moduleCode = (chunkModule, labels = scriptLabels) => `${chunkModule.ids.length}x ${clean(chunkModule.filled, labels)}`;
	const ownCode = (chunkModule) => fill(chunkModule, () => '#');

	// A script, with the other scripts it names as only `<js>`; then that, with each script it names as what that script
	// is in that same way. One level deep, because two scripts may name each other. The modules of a chunk are sorted
	// with the names in each one's code, so the order of the modules does not count, and which script each one names does.
	const labelScript = (name, labels) => {
		const file = `_next/static/${name}`;
		const chunk = chunks.get(file);
		if (!chunk) {
			return hash(clean(text(file), labels));
		}
		const code = chunk.modules.map((chunkModule) => moduleCode(chunkModule, labels)).sort();
		return hash(`${clean(chunk.outside, labels)}\n${code.join('\n')}`);
	};
	const scriptNames = hashedNames.filter((name) => name.endsWith('.js'));
	const ownLabels = new Map([...scriptLabels, ...scriptNames.map((name) => [name, labelScript(name, scriptLabels)])]);
	const modulesOf = new Map();
	for (const name of scriptNames) {
		labelOf.set(name, labelScript(name, ownLabels));
		const chunk = chunks.get(`_next/static/${name}`);
		if (chunk) {
			modulesOf.set(name, chunk.modules.map((chunkModule) => ({ code: moduleCode(chunkModule), own: ownCode(chunkModule) })));
		}
	}

	return { root, files, bytes, text, buildId, buildTime, times, clean, moduleName, labelOf, cssText, modulesOf };
};

// React's page data as one text that does not depend on the order in which the build finished its parts: each row
// gets a number from the top of the tree down, a row that only holds a text is written where it is used, and the
// number of a module becomes its name. The build also cuts the data into <script> pieces of varying size, which are
// joined first.
const readPageData = (payload, build) => {
	const rows = new Map();
	const rowOrder = [];
	const hints = [];
	const data = Buffer.from(payload, 'utf8');
	let at = 0;
	while (at < data.length) {
		const colon = data.indexOf(0x3a, at);
		if (colon < 0) {
			hints.push(`? ${data.toString('utf8', at)}`);
			break;
		}
		const id = data.toString('utf8', at, colon);
		const textRow = data.toString('utf8', colon + 1, colon + 20).match(/^T([0-9a-f]+),/);
		if (textRow) {
			const begin = colon + 1 + textRow[0].length;
			const end = begin + parseInt(textRow[1], 16);
			rows.set(id, { tag: 'T', value: data.toString('utf8', begin, end) });
			rowOrder.push(id);
			at = end;
			continue;
		}
		const newline = data.indexOf(0x0a, colon);
		const end = newline < 0 ? data.length : newline;
		const raw = data.toString('utf8', colon + 1, end);
		at = end + 1;
		const tag = raw.match(/^[A-Z]*/)[0];
		let value;
		try {
			value = JSON.parse(raw.slice(tag.length));
		} catch {
			value = undefined;
		}
		if (id === '') {
			hints.push(`:${raw}`);
		} else {
			rows.set(id, { tag, value, raw });
			rowOrder.push(id);
		}
	}

	const isTextRow = (id) => rows.get(id).tag === '' && typeof rows.get(id).value === 'string';
	const referenceIn = (value) => {
		const match = typeof value === 'string' ? value.match(ROW_REFERENCE) : null;
		return match && rows.has(match[2]) ? { kind: match[1], id: match[2], path: match[3] } : undefined;
	};
	const isWrittenInPlace = (reference) => !reference.kind && !reference.path && isTextRow(reference.id);
	const referencesOf = (value, found = []) => {
		const reference = referenceIn(value);
		if (reference) {
			found.push(reference);
		} else if (value && typeof value === 'object') {
			Object.values(value).forEach((child) => referencesOf(child, found));
		}
		return found;
	};

	const number = new Map();
	const visit = (id) => {
		if (number.has(id)) {
			return;
		}
		number.set(id, number.size);
		const row = rows.get(id);
		if (row.tag !== 'T' && row.value !== undefined) {
			referencesOf(row.value)
				.filter((reference) => !isWrittenInPlace(reference))
				.forEach((reference) => visit(reference.id));
		}
	};
	if (rows.has('0')) {
		visit('0');
	}
	rowOrder
		.filter((id) => !number.has(id) && !isTextRow(id))
		.sort((first, second) => build.cleanText(rows.get(first).raw ?? '').localeCompare(build.cleanText(rows.get(second).raw ?? '')))
		.forEach(visit);

	const rewrite = (value, depth = 0) => {
		const reference = referenceIn(value);
		if (reference) {
			return isWrittenInPlace(reference) && depth < 5
				? rewrite(rows.get(reference.id).value, depth + 1)
				: `$${reference.kind}c${number.get(reference.id)}${reference.path}`;
		}
		if (Array.isArray(value)) {
			return value.map((child) => rewrite(child, depth));
		}
		if (value && typeof value === 'object') {
			return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, rewrite(child, depth)]));
		}
		return value;
	};
	const lines = [...number.entries()]
		.sort((first, second) => first[1] - second[1])
		.map(([id, position]) => {
			const row = rows.get(id);
			if (row.tag === 'T') {
				return `c${position}:T${build.cleanText(JSON.stringify(row.value))}`;
			}
			if (row.value === undefined) {
				return `c${position}:${build.cleanText(row.raw)}`;
			}
			const value = rewrite(row.value);
			if (row.tag === 'I' && Array.isArray(value)) {
				value[0] = build.moduleName(String(value[0]));
			}
			return `c${position}:${row.tag}${build.cleanText(JSON.stringify(value))}`;
		});
	return [...lines, ...hints.map(build.cleanText)].join('\n');
};

// One address: its stylesheets in load order, every built file it names, its HTML without the page data, the page data.
const readPage = (build, file) => {
	const html = build.text(file);
	const pieces = [];
	const rest = html.replace(/<script>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g, (script, list) => {
		const [kind, value] = JSON.parse(list);
		if (kind !== 1) {
			return script;
		}
		pieces.push(value);
		return '';
	});
	const stylesheets = [...rest.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)]
		.map((link) => link[0].match(/href="\/_next\/static\/(chunks\/[^"]+)"/)?.[1])
		.filter(Boolean);
	const labelOf = (name) => build.labelOf.get(name);
	const named = [...rest.matchAll(HASHED_NAME)]
		.map((match) => match[0])
		.filter((name) => labelOf(name) && !stylesheets.includes(name));
	const withModuleNames = rest.replace(
		/"runtimeModuleIds":\[([\d,]*)\]/g,
		(match, ids) => `"runtimeModuleIds":[${ids.split(',').filter(Boolean).map(build.moduleName).join(',')}]`,
	);
	return {
		stylesheets: stylesheets.map((name) => `${name}#${labelOf(name)}`),
		stylesheetContents: stylesheets.map(labelOf),
		css: stylesheets.map((name) => build.cssText.get(name)),
		named: named.map((name) => `${name}#${labelOf(name)}`),
		namedContents: named.map(labelOf),
		// Every name in it is compared by what it names, in order, in the two lists above; here only its kind.
		html: build.clean(withModuleNames),
		pageData: readPageData(pieces.join(''), build),
	};
};

const numberShortNames = (text) => {
	const source = ts.createSourceFile('code.js', text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
	return fillNames(text, findNames(source, source, 0));
};

// sw.js, made by `serwist build` with esbuild: its precache list is sorted by file name and so by hash, and esbuild
// picks its short names by how often each letter is in the file, the hashed names of that list included.
const readServiceWorker = (build, file) => {
	const text = build.text(file);
	const list = text.match(/\[\{revision:[\s\S]*?\}\]/)?.[0];
	if (!list) {
		return build.cleanText(text);
	}
	const entries = [...list.matchAll(/\{revision:(null|"[^"]*"),url:"([^"]*)"\}/g)].map(
		(entry) => `${entry[1]} ${build.cleanText(entry[2])}`,
	);
	return `${numberShortNames(build.cleanText(text.replace(list, '[]')))}\n${entries.sort().join('\n')}`;
};

const startedAt = Date.now();
const before = readBuild(path.resolve(beforeRoot));
const after = readBuild(path.resolve(afterRoot));
const differences = [];
const notes = [];
const counts = { pages: 0, pageData: 0, built: 0, other: 0 };
const report = (kind, file, detail) => differences.push({ kind, file, detail });

// In the page data, sw.js and every other file, a name becomes what the file it names is when the other build has a
// file that is the same. A file only one build has is listed under "built file" already, so a name of it keeps only its
// kind: otherwise every page that names it would be listed as well.
const afterLabels = new Set(after.labelOf.values());
const labelsInBoth = new Set([...before.labelOf.values()].filter((label) => afterLabels.has(label)));
for (const build of [before, after]) {
	const labels = new Map([...build.labelOf].filter(([, label]) => labelsInBoth.has(label)));
	build.cleanText = (value) => build.clean(value, labels);
	if (!build.buildId) {
		notes.push(`${build.root}: no build id found (_next/static/<id>/_buildManifest.js)`);
	}
	if (!build.buildTime) {
		notes.push(`${build.root}: the build time was not found: ${build.times.size} 13-digit numbers in the chunks (${[...build.times].join(', ')})`);
	}
}

const pathKey = (build, file) => (build.buildId ? file.replaceAll(build.buildId, '<build-id>') : file);
const filesOf = (build) => new Map(build.files.filter((file) => !/^_next\/static\/(chunks|media)\//.test(file)).map((file) => [pathKey(build, file), file]));
const beforeFiles = filesOf(before);
const afterFiles = filesOf(after);

for (const key of new Set([...beforeFiles.keys(), ...afterFiles.keys()])) {
	const beforeFile = beforeFiles.get(key);
	const afterFile = afterFiles.get(key);
	if (!beforeFile || !afterFile) {
		report('file', key, beforeFile ? 'only in before' : 'only in after');
		continue;
	}
	const extension = path.extname(key);
	if (extension === '.html') {
		counts.pages++;
		const old = readPage(before, beforeFile);
		const now = readPage(after, afterFile);
		const oldCss = old.css.join('\n');
		const nowCss = now.css.join('\n');
		if (oldCss !== nowCss) {
			const difference = firstDifference(oldCss, nowCss);
			const sheetAt = (page, at) => {
				let end = 0;
				return page.css.findIndex((css) => (end += css.length + 1) > at);
			};
			const oldSheet = sheetAt(old, difference.at);
			const nowSheet = sheetAt(now, difference.at);
			report('css in load order', key, `first in stylesheet ${oldSheet + 1} of ${old.css.length} before (${old.stylesheets[oldSheet]}), ${nowSheet + 1} of ${now.css.length} after (${now.stylesheets[nowSheet]}):\n      before ${difference.before}\n      after  ${difference.after}`);
		}
		if (old.stylesheetContents.join() !== now.stylesheetContents.join()) {
			if (oldCss === nowCss) {
				notes.push(`${key}: the same CSS in the same order, split into other files (${old.css.length} -> ${now.css.length} stylesheets)`);
			} else {
				report('stylesheet list', key, `the stylesheets in load order, as name#content:\n      before ${old.stylesheets.join(' ')}\n      after  ${now.stylesheets.join(' ')}`);
			}
		}
		if (old.namedContents.join() !== now.namedContents.join()) {
			const differing = old.namedContents.findIndex((content, index) => content !== now.namedContents[index]);
			const position = differing < 0 ? old.namedContents.length : differing;
			report('other built files named', key, `${old.named.length} before, ${now.named.length} after; first different at ${position + 1}: before ${old.named[position]}, after ${now.named[position]}`);
		}
		if (old.html !== now.html) {
			const difference = firstDifference(old.html, now.html);
			report('html', key, `at character ${difference.at}:\n      before ${difference.before}\n      after  ${difference.after}`);
		}
		if (old.pageData !== now.pageData) {
			report('page data in html', key, firstDifferentRow(old.pageData, now.pageData));
		}
		continue;
	}
	const oldText = TEXT_EXTENSIONS.has(extension) ? before.text(beforeFile) : undefined;
	if (oldText !== undefined && isPageData(key, oldText)) {
		counts.pageData++;
		const old = readPageData(oldText, before);
		const now = readPageData(after.text(afterFile), after);
		if (old !== now) {
			report('page data', key, firstDifferentRow(old, now));
		}
		continue;
	}
	counts.other++;
	if (key === 'sw.js') {
		const old = readServiceWorker(before, beforeFile);
		const now = readServiceWorker(after, afterFile);
		if (old !== now) {
			const difference = firstDifference(old, now);
			report('service worker', key, `at character ${difference.at}:\n      before ${difference.before}\n      after  ${difference.after}`);
		}
	} else if (oldText !== undefined) {
		const old = before.cleanText(oldText);
		const now = after.cleanText(after.text(afterFile));
		if (old !== now) {
			const difference = firstDifference(old, now);
			report('file', key, `at character ${difference.at}:\n      before ${difference.before}\n      after  ${difference.after}`);
		}
	} else if (hash(before.bytes(beforeFile)) !== hash(after.bytes(afterFile))) {
		report('file', key, 'the bytes differ');
	}
}

// The built files in _next/static: the same contents, whatever their names.
const contentsOf = (build) => {
	const byContent = new Map();
	for (const [name, content] of build.labelOf) {
		byContent.set(content, [...(byContent.get(content) ?? []), `_next/static/${name}`]);
	}
	return byContent;
};
const beforeContents = contentsOf(before);
const afterContents = contentsOf(after);
for (const content of new Set([...beforeContents.keys(), ...afterContents.keys()])) {
	const old = beforeContents.get(content) ?? [];
	const now = afterContents.get(content) ?? [];
	counts.built += Math.min(old.length, now.length);
	if (old.length !== now.length) {
		report('built file', (old[0] ?? now[0]).slice(13), old.length > now.length ? `only in before (${old.join(' ')})` : `only in after (${now.join(' ')})`);
	}
}
// When scripts differ, the modules tell whether the code differs or only how it is split into chunks, and which
// module's own code changed: the modules that import it then differ only in the name they use for it.
if (differences.some((difference) => difference.kind === 'built file' && difference.file.endsWith('.js'))) {
	const kindsOf = (build, part) => new Set([...build.modulesOf.values()].flat().map((chunkModule) => chunkModule[part]));
	const onlyIn = (first, second) => [...first].filter((code) => !second.has(code));
	const oldCode = kindsOf(before, 'code');
	const nowCode = kindsOf(after, 'code');
	const oldOwn = kindsOf(before, 'own');
	const nowOwn = kindsOf(after, 'own');
	const ownBefore = onlyIn(oldOwn, nowOwn);
	const ownAfter = onlyIn(nowOwn, oldOwn);
	notes.push(
		`modules: ${onlyIn(oldCode, nowCode).length} only before and ${onlyIn(nowCode, oldCode).length} only after; of those, ${ownBefore.length} before and ${ownAfter.length} after differ in their own code, the rest only in the names of the modules they import`,
	);
	if (onlyIn(oldCode, nowCode).length === 0 && onlyIn(nowCode, oldCode).length === 0) {
		notes.push('  the same modules, split into other chunks');
	}
	for (const own of ownBefore.slice(0, SHOWN)) {
		const closest = ownAfter.toSorted((first, second) => Math.abs(first.length - own.length) - Math.abs(second.length - own.length))[0];
		const difference = firstDifference(own, closest ?? '');
		notes.push(`  module code before ${difference.before}\n         closest after ${difference.after}`);
	}
	for (const own of ownAfter.slice(ownBefore.length, ownBefore.length + SHOWN)) {
		notes.push(`  module only after: ${JSON.stringify(own.slice(0, 220))}`);
	}
}

console.log(`before: ${before.root} (build id ${before.buildId}, build time ${before.buildTime})`);
console.log(`after:  ${after.root} (build id ${after.buildId}, build time ${after.buildTime})`);
console.log(`compared: ${counts.pages} pages, ${counts.pageData} page data files, ${counts.built} built files in _next/static matched by content, ${counts.other} other files`);
const kinds = Map.groupBy(differences, (difference) => difference.kind);
for (const [kind, list] of kinds) {
	console.log(`\n${kind}: ${list.length} different`);
	for (const difference of list.slice(0, SHOWN)) {
		console.log(`  ${difference.file}: ${difference.detail}`);
	}
	if (list.length > SHOWN) {
		console.log(`  … and ${list.length - SHOWN} more (--all shows every one)`);
	}
}
if (notes.length > 0) {
	console.log(`\nnotes:\n${notes.map((note) => `  ${note}`).join('\n')}`);
}
console.log(`\n${differences.length === 0 ? 'EQUAL' : `DIFFERENT: ${differences.length} differences`} (${((Date.now() - startedAt) / 1000).toFixed(1)} s)`);
process.exit(differences.length === 0 ? 0 : 1);
