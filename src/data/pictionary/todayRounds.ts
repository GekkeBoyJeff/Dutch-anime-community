// Anime Pictionary's rounds of today on this device, kept in the browser's IndexedDB: each with its number of the day,
// the anime, how it ended and a small picture of its drawing. The stack shows them beside the stack and the
// "Publieksscherm" between rounds. They never leave the device, so they need no internet and no access; a new day, in
// Dutch time, starts empty, and its first round takes the place of the day before.

import { createStore, get, update } from 'idb-keyval';

import { getDutchDay } from '@/lib/formatDates';
import { renderDrawing } from '@/lib/pictionary/renderDrawing';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';

// One round played today on this device.
export type TodayRound = {
	// Its number of the day on this device, from 1.
	number: number;
	// The MAL id of the anime, or null for a round without one.
	malId: number | null;
	// The anime's title as the game shows it.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// A small picture of the drawing, as a data address that Media shows as it is; null when it was drawn on paper or
	// nothing was drawn.
	thumbnail: string | null;
	// When it ended.
	endedAt: Date;
};

// A round as it ends, before it has its number of the day and the picture of its drawing.
type EndedRound = {
	// The MAL id of the anime, or null for a round without one.
	malId: number | null;
	// The anime's title as the game shows it.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The drawing made on this screen; null when it was drawn on paper.
	drawing: PictionaryDrawing | null;
	// When it ended.
	endedAt: Date;
};

// What the device keeps: the day, as getDutchDay writes it ("2026-12-14"), and its rounds in the order they ended.
type StoredRounds = {
	day: string;
	rounds: TodayRound[];
};

// A database of its own in IndexedDB, so clearing it touches nothing else. It opens on the first read or write, in the
// browser; the build never reaches it.
const roundsStore = createStore('dac-pictionary-rounds', 'rounds');
const ROUNDS_KEY = 'today';

// The width of the picture of a drawing, in pixels: twice the widest the card of today's drawings shows it, so it stays
// sharp on a sharp screen. Its height follows the drawing's shape.
const THUMBNAIL_WIDTH = 480;
const THUMBNAIL_QUALITY = 0.8;

// The rounds kept for `day`; none when the device keeps another day, or nothing yet.
const readRounds = (stored: StoredRounds | undefined, day: string): TodayRound[] => {
	if (!stored || stored.day !== day) {
		return [];
	}

	return stored.rounds;
};

// A small WebP of the drawing on its white paper (a browser that cannot write WebP, such as Safari, gives a PNG); null
// when nothing was drawn.
const makeThumbnail = (drawing: PictionaryDrawing): string | null => {
	if (drawing.steps.length === 0) {
		return null;
	}

	const canvas = document.createElement('canvas');
	// A fill reads every pixel of the canvas back.
	const context = canvas.getContext('2d', { willReadFrequently: true });

	if (!context) {
		return null;
	}

	canvas.width = THUMBNAIL_WIDTH;
	canvas.height = Math.round(THUMBNAIL_WIDTH * drawing.aspect);
	renderDrawing(context, drawing.steps, THUMBNAIL_WIDTH);

	return canvas.toDataURL('image/webp', THUMBNAIL_QUALITY);
};

// Today's rounds on this device, the last one first, for the drawings beside the stack and on the "Publieksscherm".
// Empty on a new day.
export const loadTodayRounds = async (): Promise<TodayRound[]> => {
	const stored = await get<StoredRounds>(ROUNDS_KEY, roundsStore);

	return readRounds(stored, getDutchDay(new Date())).toReversed();
};

// Keeps a round as it ends, numbered after the rounds of its day, with a small picture of its drawing; the first round
// of a new day replaces the day before. Returns the number it gave the round.
export const addTodayRound = async (round: EndedRound): Promise<number> => {
	const day = getDutchDay(round.endedAt);
	const thumbnail = round.drawing ? makeThumbnail(round.drawing) : null;
	let number = 1;

	await update<StoredRounds>(ROUNDS_KEY, (stored) => {
		const rounds = readRounds(stored, day);

		number = rounds.length + 1;

		return {
			day,
			rounds: [
				...rounds,
				{
					number,
					malId: round.malId,
					title: round.title,
					guessedAfterSeconds: round.guessedAfterSeconds,
					thumbnail,
					endedAt: round.endedAt,
				},
			],
		};
	}, roundsStore);

	return number;
};
