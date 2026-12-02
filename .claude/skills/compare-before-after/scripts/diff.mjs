// What: compares two captures of capture.mjs element by element and prints every computed style, class path or box that
// differs, counted per kind of difference.
// Why: a restructure must change nothing a visitor sees; this lists what did change, so every difference is either
// explained or fixed.
// Use: node diff.mjs <before.json> <after.json>
//      "IDENTICAL" means nothing differs. A renamed class shows up as "path"; a renamed custom property as its old name
//      becoming undefined.
import { readFileSync } from 'node:fs';

const [beforeFile, afterFile] = process.argv.slice(2);
const before = JSON.parse(readFileSync(beforeFile, 'utf8'));
const after = JSON.parse(readFileSync(afterFile, 'utf8'));
const counts = new Map();

if (before.length !== after.length) {
	console.log(`element count differs: ${before.length} -> ${after.length}`);
}

const length = Math.min(before.length, after.length);

for (let index = 0; index < length; index++) {
	const old = before[index];
	const now = after[index];
	const changes = [];

	if (old.path !== now.path) {
		changes.push(`path ${old.path} -> ${now.path}`);
	}

	if (old.box !== now.box) {
		changes.push('box');
	}

	for (const property of Object.keys(old.props)) {
		if (old.props[property] !== now.props[property]) {
			changes.push(`${property}: ${old.props[property]} -> ${now.props[property]}`);
		}
	}

	for (const change of changes) {
		const key = `${now.path} | ${change}`;
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
}

for (const [key, count] of counts) {
	console.log(`${count}x ${key}`);
}

console.log(counts.size === 0 ? 'IDENTICAL' : `${counts.size} kinds of difference`);
