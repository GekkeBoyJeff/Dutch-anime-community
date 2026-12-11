// What: the round on stage, kept for this tab: the anime, the hints drawn, when the time started and the time added, and
// the seconds left or used; and how a round ended, as the screens show it.
// Why: on stage a bumped laptop can reload the page in the middle of a round; the drawer must come back to the same
// anime and hints with the time that was left, not a fresh minute. sessionStorage survives a reload and ends with the
// tab, so leaving the stage ends the round. (The hints themselves need no saving: they come out the same every time.)
// Use: saveRound(round) after every change, loadRound() when the page opens, clearRound() when the round ends;
// getRemainingSeconds(round, settings.roundSeconds, Date.now()) every second, shown as formatRoundTime(seconds);
// formatRoundOutcome(answer.guessedAfterSeconds) once it ended, in a tag with the tone
// getRoundOutcomeTone(answer.guessedAfterSeconds).

import type { TagTone } from '@/materials/basics/Tag/Tag';

const STORAGE_KEY = 'dac-pictionary:round';

// One round, from the anime the player chose until the host says how it ended.
export type PictionaryRound = {
	// The MAL id of the anime.
	malId: number;
	// The hints drawn, by their place (0 to 2), the one drawn now last. Empty until the player picks one, and while they
	// draw something they know themselves.
	drawnHints: number[];
	// When the time started, in milliseconds; null until "Start de ronde".
	startedAt: number | null;
	// The seconds the host added on top of the time per round.
	extraSeconds: number;
	// Whether the host took the limit off with "Geen limiet".
	hasNoLimit: boolean;
};

// Safari's private mode and locked-down browsers can throw on any sessionStorage call, and the round must still work;
// then it lives here for as long as the page is open.
let memoryRound: string | null = null;

const isRound = (value: unknown): value is PictionaryRound => {
	const round = value as PictionaryRound | null;

	return typeof round?.malId === 'number' && Array.isArray(round.drawnHints) && typeof round.extraSeconds === 'number';
};

// The round of this tab, or null. There is no window while the page is rendered for the static export.
export const loadRound = (): PictionaryRound | null => {
	if (typeof window === 'undefined') {
		return null;
	}

	let raw = memoryRound;

	try {
		raw = sessionStorage.getItem(STORAGE_KEY) ?? memoryRound;
	} catch {
		// Read from memory above.
	}

	try {
		const parsed: unknown = JSON.parse(raw ?? 'null');

		return isRound(parsed) ? parsed : null;
	} catch {
		return null;
	}
};

export const saveRound = (round: PictionaryRound): void => {
	memoryRound = JSON.stringify(round);

	try {
		sessionStorage.setItem(STORAGE_KEY, memoryRound);
	} catch {
		// Kept in memory above, which is enough for this tab's round.
	}
};

export const clearRound = (): void => {
	memoryRound = null;

	try {
		sessionStorage.removeItem(STORAGE_KEY);
	} catch {
		// Nothing was stored there.
	}
};

// The seconds from the start until `now` (in milliseconds); 0 before the start.
export const getElapsedSeconds = (round: PictionaryRound, now: number): number => {
	if (round.startedAt === null) {
		return 0;
	}

	return Math.max(0, Math.floor((now - round.startedAt) / 1000));
};

// The seconds left at `now`: all of them before the start, 0 once the time is up.
export const getRemainingSeconds = (round: PictionaryRound, roundSeconds: number, now: number): number => {
	const totalSeconds = roundSeconds + round.extraSeconds;

	return Math.max(0, totalSeconds - getElapsedSeconds(round, now));
};

// The round with `seconds` more to draw from `now`. After the time ran out it counts from now: "+30 s" on 0:00 gives
// 30 seconds, however long the round stood at 0:00.
export const addSeconds = (round: PictionaryRound, roundSeconds: number, seconds: number, now: number): PictionaryRound => {
	const totalSeconds = Math.max(roundSeconds + round.extraSeconds, getElapsedSeconds(round, now));

	return {
		...round,
		extraSeconds: totalSeconds + seconds - roundSeconds,
	};
};

// Seconds as a clock: 42 as "0:42", 75 as "1:15".
export const formatRoundTime = (seconds: number): string => {
	const minutes = Math.floor(seconds / 60);
	const restSeconds = String(seconds % 60).padStart(2, '0');

	return `${minutes}:${restSeconds}`;
};

// How a round ended, for the last screen, the "Publieksscherm" and the saved picture.
export type RoundAnswer = {
	// The anime it was.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The event in DAC's stamp, or null for none.
	eventName: string | null;
	// The day, as the stamp shows it: "Zaterdag 21 november 2026".
	day: string;
};

// How a round ended, as the last screen, the "Publieksscherm" and the saved picture say it: "Geraden in 0:42", or
// "Niet geraden" when nobody guessed it.
export const formatRoundOutcome = (guessedAfterSeconds: number | null): string => {
	if (guessedAfterSeconds === null) {
		return 'Niet geraden';
	}

	return `Geraden in ${formatRoundTime(guessedAfterSeconds)}`;
};

// The tone of the tag that says how a round ended: green when it was guessed, plain when it was not.
export const getRoundOutcomeTone = (guessedAfterSeconds: number | null): TagTone => {
	if (guessedAfterSeconds === null) {
		return 'default';
	}

	return 'good';
};
