// What: fails when a class or custom property in a stylesheet in src/, or the name of a file there, uses a Dutch word
// (dutchWords.mjs), and prints each one with the English word to use; and when two files in src/ have the same name.
// Why: everything in the code is English and only what a visitor reads is Dutch, but the route folders keep their
// Dutch names because a folder is the address. Without a check, those words spread into classes and files. Every module
// has the same folders (data, lib, components), so a file is found by its name, and only when that name is the only one.
// Use: npm run names (also part of npm run check); the hook in .claude/settings.json runs it after every file Claude
// writes or edits.

import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

import { DUTCH_WORDS } from './dutchWords.mjs';

// A name split into its words: `members-row`, `--card-gap` and `MeHeader` all become lower-case words.
const splitWords = (name) => name
	.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
	.toLowerCase()
	.split(/[^a-z]+/)
	.filter(Boolean);

const problems = [];
const pathsByName = new Map();

const checkName = (name, place, kind) => {
	for (const word of splitWords(name)) {
		if (Object.hasOwn(DUTCH_WORDS, word)) {
			problems.push(`${place}: ${kind} "${name}" uses the Dutch word "${word}": use "${DUTCH_WORDS[word]}".`);
		}
	}
};

// Only files: a route folder keeps its Dutch name, because the folder is the address.
for (const entry of readdirSync('src', {
	recursive: true,
	withFileTypes: true,
})) {
	if (!entry.isFile()) {
		continue;
	}

	const extension = extname(entry.name);
	const path = join(entry.parentPath, entry.name);

	checkName(basename(entry.name, extension), path, 'file');

	// The names in src/app are Next.js's own (page.jsx, layout.jsx).
	if (!path.startsWith(join('src', 'app'))) {
		pathsByName.set(entry.name, [...(pathsByName.get(entry.name) ?? []), path]);
	}

	if (extension !== '.scss') {
		continue;
	}

	readFileSync(path, 'utf8').split('\n').forEach((line, index) => {
		// A class follows a space, a combinator, `&`, `(` or `:`; a digit or letter before the dot is a number (`0.5rem`)
		// or a Sass call (`map.get`). Chained classes (`.body.is-small`) are read as one name and split into words.
		for (const [, className] of line.matchAll(/(?:^|[\s&>+~,(:])\.([a-zA-Z_][\w.-]*)/g)) {
			checkName(className, `${path}:${index + 1}`, 'class');
		}

		for (const [, property] of line.matchAll(/--([a-zA-Z][\w-]*)/g)) {
			checkName(`--${property}`, `${path}:${index + 1}`, 'custom property');
		}
	});
}

const sameNames = [...pathsByName.values()].filter((paths) => paths.length > 1);

if (sameNames.length > 0) {
	console.error('Files with the same name: give one of them a name that says what is different about it.');
	console.error(sameNames.map((paths) => paths.join(' and ')).join('\n'));
	process.exitCode = 1;
}

if (problems.length > 0) {
	console.error(`Dutch words in names in the code (everything in the code is English: readable-code.md, "Language"):`);
	console.error(problems.join('\n'));
	process.exit(1);
}
