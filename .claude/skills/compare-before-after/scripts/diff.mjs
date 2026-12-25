// What: compares two captures of capture.mjs element by element and prints every computed style, class path, box or
// text that differs, every property only one of the two holds, and the elements past the end of the shorter capture,
// counted per kind of difference. What only the clock changes is printed apart, as known noise: a time that counts on
// by itself, the greeting of the time of day, and the width and place of what grew with such a text.
// Why: a restructure must change nothing a visitor sees; this lists what did change, so every difference is either
// explained or fixed.
// Use: node diff.mjs <before.json> <after.json>   the earlier capture first, both of one day
//      "IDENTICAL" means nothing differs. A renamed class shows up as "path"; a renamed custom property as its old name
//      becoming undefined; a changed label as "text". "IDENTICAL apart from known noise" means only the lines under
//      "known noise" differ: read them, they are not left out.
//      Exit code 0: IDENTICAL, also apart from known noise. 1: any other difference. 2: wrong use.
import { existsSync, readFileSync } from 'node:fs';

const [beforeFile, afterFile] = process.argv.slice(2);

const stopWith = (problem) => {
	console.error(`${problem}\nUse: node diff.mjs <before.json> <after.json>`);
	process.exit(2);
};

// A capture without one element is a page that did not load: two of them would be "IDENTICAL".
const readCapture = (file) => {
	const rows = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];

	return rows.length > 0 ? rows : stopWith(`${file ?? 'A capture'} is missing or holds no elements: capture it again.`);
};

const before = readCapture(beforeFile);
const after = readCapture(afterFile);
const counts = new Map();
const noise = new Map();

// A time that counts on by itself: "over 6 dagen", "over 2 uur 55", "over 2:05", "nog 29 minuten", "5 minuten geleden".
// A clock time or a date on its own ("Wo 30 dec · 20:00", "11:00 – 18:00") is not: when it changed, the code may have.
const MINUTES = {
	seconde: 1 / 60,
	seconden: 1 / 60,
	minuut: 1,
	minuten: 1,
	uur: 60,
	uren: 60,
	dag: 1440,
	dagen: 1440,
	week: 10_080,
	weken: 10_080,
	maand: 43_200,
	maanden: 43_200,
	jaar: 525_600,
	jaren: 525_600,
};
const MINUTES_PER_DAY = MINUTES.dag;
const UNIT = '(?:seconden?|minuut|minuten|uren|uur|dagen|dag|weken|week|maanden|maand|jaren|jaar)';
const AMOUNT = `\\d+\\s+${UNIT}(?:\\s+(?:en\\s+)?\\d+(?:\\s+${UNIT})?)?`;
const AMOUNT_PARTS = new RegExp(`^(\\d+)\\s+(${UNIT})(?:\\s+(?:en\\s+)?(\\d+)(?:\\s+(${UNIT}))?)?$`, 'i');
const COUNTING = new RegExp(`\\b(over|nog)\\s+(\\d+:\\d\\d|${AMOUNT})\\b|\\b(${AMOUNT})\\s+geleden\\b`, 'gi');
// The greeting of Start, which changes at 12:00 and 18:00 (getGreeting in StartPage.jsx).
const GREETING = /\bGoede(?:morgen|middag|navond)\b/g;

// "2:05" and "2 uur 55" are 125 minutes; a number without a unit after "uur" is minutes.
const toMinutes = (amount) => {
	const [hours, minutes] = amount.split(':');

	if (minutes !== undefined) {
		return Number(hours) * 60 + Number(minutes);
	}

	const [, first, unit, second = 0, secondUnit = 'minuten'] = amount.match(AMOUNT_PARTS);

	return first * MINUTES[unit.toLowerCase()] + second * MINUTES[secondUnit.toLowerCase()];
};

// The times in a text that count on, in minutes, and the text with only their amounts hidden: "over", "nog" and
// "geleden" stay as they are written.
const readClock = (text) => {
	const times = [];
	const rest = text.replace(COUNTING, (phrase, ahead, amountAhead, amountAgo) => {
		const amount = amountAhead ?? amountAgo;

		times.push({
			minutes: toMinutes(amount),
			isAhead: Boolean(ahead),
		});

		return phrase.replace(amount, '<time>');
	});

	return {
		times,
		rest: rest.replace(GREETING, '<greeting>'),
	};
};

// Whether only the clock moved between the earlier and the later capture of one day: every time ahead went down and
// every time ago went up, by a day at most, and the rest of the text stayed as it was.
const isCountingTime = (old, now) => {
	if (old === now) {
		return false;
	}

	const earlier = readClock(old);
	const later = readClock(now);

	return earlier.rest === later.rest && earlier.times.every(({ minutes, isAhead }, index) => {
		const passed = isAhead ? minutes - later.times[index].minutes : later.times[index].minutes - minutes;

		return passed >= 0 && passed <= MINUTES_PER_DAY;
	});
};

// A text that counts on gets wider or narrower, and so do the elements that hold it and take their width from it. What
// moves with it is its width and its place across, never its height or its place down.
const ACROSS = new Set(['width', 'inline-size', 'left', 'right', 'inset-inline-start', 'inset-inline-end', 'perspective-origin', 'transform-origin']);
const NUMBER = /-?\d+(?:\.\d+)?/g;

const readBox = (row) => row.box.split(',').map(Number);
// Its computed width, or for an inline element (width "auto") the width of its box.
const readWidth = (row) => {
	const width = Number.parseFloat(row.props.width);

	return Number.isNaN(width) ? readBox(row)[2] : width;
};
const getWidthChange = (index) => readWidth(after[index]) - readWidth(before[index]);

// The same apart from its numbers, and no number moved further than the text's width changed (a pixel of rounding on top).
const movesWithText = (old, now, widthChange) => {
	const oldNumbers = String(old).match(NUMBER) ?? [];
	const nowNumbers = String(now).match(NUMBER) ?? [];

	return String(old).replace(NUMBER, '#') === String(now).replace(NUMBER, '#')
		&& oldNumbers.every((number, at) => Math.abs(number - nowNumbers[at]) <= Math.abs(widthChange) + 1);
};

const add = (list, key) => list.set(key, (list.get(key) ?? 0) + 1);

if (before.length !== after.length) {
	console.log(`element count differs: ${before.length} -> ${after.length}`);
}

const length = Math.min(before.length, after.length);
// Per element whose text counts on, and per element that holds it and grew just as much (capture.mjs writes each one's
// parent): how much wider the text got.
const widthChanges = new Map();

for (let index = 0; index < length; index++) {
	if (isCountingTime(before[index].text ?? '', after[index].text ?? '')) {
		const widthChange = getWidthChange(index);

		widthChanges.set(index, widthChange);

		// A holder whose width did not change, or changed by more, does not take its width from the text.
		const growsAlong = (holder) => getWidthChange(holder) !== 0 && Math.abs(getWidthChange(holder) - widthChange) <= 0.5;
		let holder = widthChange === 0 ? -1 : after[index].parent ?? -1;

		while (holder >= 0 && !widthChanges.has(holder) && growsAlong(holder)) {
			widthChanges.set(holder, widthChange);
			holder = after[holder].parent ?? -1;
		}
	}
}

const isClockNoise = (kind, old, now, index) => {
	const widthChange = widthChanges.get(index);

	if (widthChange === undefined) {
		return false;
	}

	if (kind === 'text') {
		return isCountingTime(old.text ?? '', now.text ?? '');
	}

	if (kind === 'box') {
		const [x, y, width, height] = readBox(old);
		const [nowX, nowY, nowWidth, nowHeight] = readBox(now);

		return y === nowY && height === nowHeight && movesWithText(`${x} ${width}`, `${nowX} ${nowWidth}`, widthChange);
	}

	return ACROSS.has(kind) && movesWithText(old.props[kind], now.props[kind], widthChange);
};

for (let index = 0; index < length; index++) {
	const old = before[index];
	const now = after[index];
	const changes = [];

	if (old.path !== now.path) {
		changes.push(['path', `path ${old.path} -> ${now.path}`]);
	}

	if (old.parent !== now.parent) {
		changes.push(['parent', `parent row ${old.parent} -> ${now.parent}`]);
	}

	if (old.box !== now.box) {
		changes.push(['box', 'box']);
	}

	if (old.text !== now.text) {
		changes.push(['text', `text: ${JSON.stringify(old.text)} -> ${JSON.stringify(now.text)}`]);
	}

	for (const property of new Set([...Object.keys(old.props), ...Object.keys(now.props)])) {
		if (old.props[property] !== now.props[property]) {
			changes.push([property, `${property}: ${old.props[property]} -> ${now.props[property]}`]);
		}
	}

	for (const [kind, change] of changes) {
		add(isClockNoise(kind, old, now, index) ? noise : counts, `${now.path} | ${change}`);
	}
}

// The elements after the last one the shorter capture holds. The rows are compared in order, so these are the last
// rows of the longer capture, not always the element that was added or removed.
for (const [side, rows] of [['before', before], ['after', after]]) {
	for (const row of rows.slice(length)) {
		add(counts, `${row.path} | past the end, in ${side}${row.text ? `: ${JSON.stringify(row.text)}` : ''}`);
	}
}

for (const [key, count] of counts) {
	console.log(`${count}x ${key}`);
}

if (noise.size > 0) {
	console.log('known noise, a time that counts on or the greeting of the time of day:');

	for (const [key, count] of noise) {
		console.log(`  ${count}x ${key}`);
	}
}

if (counts.size > 0 || before.length !== after.length) {
	console.log(`${counts.size} kinds of difference${before.length === after.length ? '' : ', and the element count differs'}`);
	process.exit(1);
}

console.log(noise.size === 0 ? 'IDENTICAL' : `IDENTICAL apart from known noise (${noise.size} kinds, listed above)`);
