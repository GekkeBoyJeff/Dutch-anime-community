// Anime Pictionary's rounds of today on this device, kept in the browser's IndexedDB: each with its number of the day,
// the anime (for a round without a card, the one the player named, also after it ended), how it ended and a small
// picture of its drawing. The game shows them beside the stack ("Vandaag getekend"), numbers a round after them and
// counts them on its last screen, and the "Publieksscherm" shows them between rounds. They never leave the device, so
// they need no internet and no access; a new day, in Dutch time, starts empty, and its first round takes the place of
// the day before.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { createStore, get, update } from 'idb-keyval';

import { getDutchDay } from '@/lib/formatDates';
import { renderDrawing } from '@/modules/pictionary/lib/renderDrawing';
import type { MediaProps } from '@/types/shapes';

// One round played today on this device, as "Vandaag getekend" (TodayDrawings) shows it: its number, the anime, how
// soon it was guessed and its picture. loadTodayRounds and addTodayRound give them, the last one first.
export type TodayDrawing = {
	// Its number of the day, which tells the rounds apart.
	number: number;
	// The anime that was drawn.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The drawing, or the anime's cover for a round drawn on paper. Defaults to none: an empty frame, for a round of an
	// anime without a cover.
	media?: MediaProps;
};

// One line the player drew, its points as [x, y, x, y, …].
export type DrawingStroke = {
	color: string;
	width: number;
	points: number[];
};

// A drawing of Anime Pictionary as data: its shape, the lines the player drew in order, and the line being drawn.
// The round keeps it while the player draws (usePictionaryRound), and addTodayRound makes a small picture of it.
export type PictionaryDrawing = {
	// The canvas's height divided by its width when it was drawn on.
	aspect: number;
	// The finished lines, in order.
	steps: DrawingStroke[];
	// The line being drawn right now, so the audience sees it appear; null between lines.
	live: DrawingStroke | null;
};

// A round as it ended, made once when the host says how: the last screen, the "Publieksscherm" and the saved picture
// show it, and today's rounds on this device keep it.
export type EndedRound = {
	// Its number of the day on this device, which it got when its time started.
	number: number;
	// Whether the player drew an anime of their own, without a card.
	isOwnIdea: boolean;
	// The MAL id of the anime; null for a round without a card whose anime the player has not named.
	malId: number | null;
	// The anime's title as the game shows it, or OWN_IDEA_TITLE for a round without an anime.
	title: string;
	// The address of the anime's cover; null when the anime has none, or the round has no anime.
	picture: string | null;
	// The hints drawn, by their places, the first one opened first; empty when none was.
	drawnHints: number[];
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The seconds it was drawn: until it was guessed or ended, and when the time ran out first, the time it had.
	drawnSeconds: number;
	// Whether nobody guessed it before the time ran out ("Tijd op").
	isTimeUp: boolean;
	// When it ended.
	endedAt: Date;
};

// One round played today on this device, as the device keeps it.
type TodayRound = {
	// Its number of the day on this device, from 1.
	number: number;
	// The MAL id of the anime, or null for a round without a card whose anime the player did not name.
	malId: number | null;
	// The anime's title as the game shows it, or "Zelf bedacht" for a round without an anime.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// A small picture of the drawing, as a data address that Media shows as it is; null when it was drawn on paper or
	// nothing was drawn.
	thumbnail: string | null;
	// The address of the anime's cover, shown for a round without a drawing; null when the anime has none. A round kept
	// before the cover was kept has none.
	picture?: string | null;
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
	const context = canvas.getContext('2d');

	if (!context) {
		return null;
	}

	canvas.width = THUMBNAIL_WIDTH;
	canvas.height = Math.round(THUMBNAIL_WIDTH * drawing.aspect);
	renderDrawing(context, drawing.steps, THUMBNAIL_WIDTH);

	return canvas.toDataURL('image/webp', THUMBNAIL_QUALITY);
};

// The rounds the device keeps, the last one first, as "Vandaag getekend" shows them: each with the picture of its
// drawing, or for a round drawn on paper the anime's cover.
const toTodayDrawings = (rounds: TodayRound[]): TodayDrawing[] => {
	const lastFirst = rounds.toReversed();

	return lastFirst.map((round) => {
		const src = round.thumbnail ?? round.picture ?? null;

		return {
			number: round.number,
			title: round.title,
			guessedAfterSeconds: round.guessedAfterSeconds,
			media: src ? { src } : undefined,
		};
	});
};

// A round as "Vandaag getekend" shows it while the device is still keeping it, or when it cannot: with the anime's
// cover, because the picture of its drawing is made as it is kept.
const toTodayDrawing = (round: EndedRound): TodayDrawing => ({
	number: round.number,
	title: round.title,
	guessedAfterSeconds: round.guessedAfterSeconds,
	media: round.picture ? { src: round.picture } : undefined,
});

// The rounds of `day` (as getDutchDay writes it) on this device, the last one first, as "Vandaag getekend" shows them.
// Empty for any day but the one the device keeps.
export const loadTodayRounds = async (day: string): Promise<TodayDrawing[]> => {
	const stored = await get<StoredRounds>(ROUNDS_KEY, roundsStore);

	return toTodayDrawings(readRounds(stored, day));
};

// The rounds of `day` on this device, for "Vandaag getekend" beside the stack, the next round's number and the count on
// the last screen, and for the "Publieksscherm" between rounds. The day is in the key, so the first look after midnight
// loads the new day, which starts empty. Loaded once per day and opening, because only the game adds to them and its
// save puts them in its cache itself (useAddTodayRound); the "Publieksscherm", a second window of the same browser with
// a cache of its own, reads the list again when the game says a round ended. Loading once also keeps the pictures of
// the drawings out of the dashboard's copy on the device, which leaves such queries out. Tried without a network too,
// because the device answers it.
export const todayRoundsQuery = (day: string) => queryOptions({
	queryKey: ['pictionary', 'today', day],
	queryFn: () => loadTodayRounds(day),
	staleTime: 'static',
	networkMode: 'always',
});

// Keeps a round as it ends, with the number it got when its time started, a small picture of the drawing made on this
// screen (null when it was drawn on paper) and the anime's cover; the first round of a new day replaces the day before.
// Returns the day's rounds as "Vandaag getekend" shows them, the new one first.
export const addTodayRound = async ({ round, drawing }: { round: EndedRound; drawing: PictionaryDrawing | null }): Promise<TodayDrawing[]> => {
	const day = getDutchDay(round.endedAt);
	const thumbnail = drawing ? makeThumbnail(drawing) : null;
	let dayRounds: TodayRound[] = [];

	await update<StoredRounds>(ROUNDS_KEY, (stored) => {
		const rounds = readRounds(stored, day);

		dayRounds = [
			...rounds,
			{
				number: round.number,
				malId: round.malId,
				title: round.title,
				guessedAfterSeconds: round.guessedAfterSeconds,
				thumbnail,
				picture: round.picture,
				endedAt: round.endedAt,
			},
		];

		return {
			day,
			rounds: dayRounds,
		};
	}, roundsStore);

	return toTodayDrawings(dayRounds);
};

// Gives a round without a card the anime the player named after it ended: its title, and its cover for a round drawn on
// paper. Returns the rounds of its day as "Vandaag getekend" shows them, the last one first.
export const nameTodayRound = async (named: EndedRound): Promise<TodayDrawing[]> => {
	await update<StoredRounds | undefined>(ROUNDS_KEY, (stored) => stored && {
		...stored,
		rounds: stored.rounds.map((round) => {
			if (round.number !== named.number) {
				return round;
			}

			return {
				...round,
				malId: named.malId,
				title: named.title,
				picture: named.picture,
			};
		}),
	}, roundsStore);

	return loadTodayRounds(getDutchDay(named.endedAt));
};

// Keeps the round that ends in the rounds of its day (the game calls it when a round ends). The round goes into that
// day's list in the cache at once, so "Vandaag getekend" and the count on the last screen show it straight away, and
// the list the device kept replaces it once it is kept. Without a toast: today's rounds are extra, so a device that
// cannot keep them (its storage full or turned off) plays on with the rounds of this opening. It runs without a network
// too, because the device keeps them.
export const useAddTodayRound = () => {
	const queryClient = useQueryClient();

	return useMutation({
		networkMode: 'always',
		mutationFn: addTodayRound,
		onMutate: ({ round }) => {
			const { queryKey } = todayRoundsQuery(getDutchDay(round.endedAt));

			queryClient.setQueryData(queryKey, (todayDrawings = []) => [toTodayDrawing(round), ...todayDrawings]);
		},
		onSuccess: (todayDrawings, { round }) => {
			const { queryKey } = todayRoundsQuery(getDutchDay(round.endedAt));

			queryClient.setQueryData(queryKey, todayDrawings);
		},
	});
};

// Names the anime of a round without a card after it ended (the game calls it when the player names it on the last
// screen), and puts the rounds of its day in the cache, so "Vandaag getekend" shows the anime at once. Without a toast
// and without a network, as useAddTodayRound.
export const useNameTodayRound = () => {
	const queryClient = useQueryClient();

	return useMutation({
		networkMode: 'always',
		mutationFn: nameTodayRound,
		onSuccess: (todayDrawings, named) => {
			const { queryKey } = todayRoundsQuery(getDutchDay(named.endedAt));

			queryClient.setQueryData(queryKey, todayDrawings);
		},
	});
};
