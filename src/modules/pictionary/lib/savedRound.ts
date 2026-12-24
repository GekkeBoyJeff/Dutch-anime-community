// What: the round on stage, kept for this tab: the anime, or that the player draws one of their own without a card, the
// hints drawn, its number of the day, when the time started and the time added, and the seconds left or used; and how a
// round ended (RoundAnswer), in words and in the tone of its tag.
// Why: on stage a bumped laptop can reload the page in the middle of a round; the drawer must come back to the same
// anime and hints with the time that was left and the same number, not a fresh minute. sessionStorage survives a
// reload and ends with the tab, so leaving the stage ends the round. (The hints themselves need no saving: they come
// out the same every time.)
// Use: saveRound(round) after every change, loadRound() when the page opens, clearRound() when the round ends;
// getRoundClock(round, settings.roundSeconds, now) for what a clock shows, as formatRoundTime(clock.seconds);
// getDrawnTime(round, settings.roundSeconds, now) for whether the time ran out and how long it was drawn when it ends;
// <Button {...ADD_TIME_BUTTON} onClick={() => onRoundChange(addSeconds(round, roundSeconds, ADD_SECONDS, Date.now()))} />.

import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { TagTone } from '@/materials/basics/Tag/Tag';

const STORAGE_KEY = 'dac-pictionary:round';

// The time the "+ 30 sec" button beside the clock adds.
export const ADD_SECONDS = 30;

// The words and icon of that button, the same beside the clock in the bar and under the clock on paper.
export const ADD_TIME_BUTTON: ButtonProps = {
	value: `${ADD_SECONDS} sec`,
	icon: 'plus',
	iconPosition: 'start',
	ariaLabel: `${ADD_SECONDS} seconden erbij`,
};

// From this many seconds left, the clock turns red.
const ENDING_SECONDS = 10;

// What a round without a card goes by while the player has not named its anime: in today's rounds, on the last screen
// and on the "Publieksscherm".
export const OWN_IDEA_TITLE = 'Zelf bedacht';

// One round, from the anime the player chose until the host says how it ended.
export type PictionaryRound = {
	// Whether the player draws an anime they chose themselves, without a card and without hints ("Zelf bedacht").
	isOwnIdea: boolean;
	// The MAL id of the anime: the card's, or in a round without a card the one the player named; null while they have
	// named none, which they may also do after the round.
	malId: number | null;
	// The hints opened, by their place (0 to 2), in the order they were opened: the first is the one the player draws,
	// the others are drawn as well. Empty until the player opens one, and always in a round without a card.
	drawnHints: number[];
	// Its number of the day on this device ("Ronde 12"), given when the time starts: the rounds kept today plus one.
	// Null until "Start de tijd".
	number: number | null;
	// When the time started, in milliseconds; null until "Start de tijd".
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
	const hasNumber = round?.number === null || typeof round?.number === 'number';

	if (typeof round?.isOwnIdea !== 'boolean') {
		return false;
	}

	// Only a round without a card may be without an anime.
	const hasAnime = typeof round.malId === 'number' || (round.isOwnIdea && round.malId === null);

	return hasAnime && Array.isArray(round.drawnHints) && hasNumber && typeof round.extraSeconds === 'number';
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
const getElapsedSeconds = (round: PictionaryRound, now: number): number => {
	if (round.startedAt === null) {
		return 0;
	}

	return Math.max(0, Math.floor((now - round.startedAt) / 1000));
};

// The seconds left at `now`: all of them before the start, 0 once the time is up.
const getRemainingSeconds = (round: PictionaryRound, roundSeconds: number, now: number): number => {
	const totalSeconds = roundSeconds + round.extraSeconds;

	return Math.max(0, totalSeconds - getElapsedSeconds(round, now));
};

// What a clock of the round shows at `now`, in the bar and on paper alike.
export type RoundClockTime = {
	// The seconds it shows: those left, or without a limit those drawn so far.
	seconds: number;
	// How much of the time is left, from 1 (all of it) to 0. Without a limit there is none.
	left?: number;
	// Whether the time is in its last ENDING_SECONDS, or up.
	isEnding: boolean;
};

// The clock of the round at `now`: the time left, how much of the whole time that is, and whether it is ending; without
// a limit the time drawn so far, counting up.
export const getRoundClock = (round: PictionaryRound, roundSeconds: number, now: number): RoundClockTime => {
	if (round.hasNoLimit) {
		return {
			seconds: getElapsedSeconds(round, now),
			isEnding: false,
		};
	}

	const seconds = getRemainingSeconds(round, roundSeconds, now);

	return {
		seconds,
		left: seconds / (roundSeconds + round.extraSeconds),
		isEnding: seconds <= ENDING_SECONDS,
	};
};

// How long a round was drawn at `now`, and whether its time ran out: when it ends, for its last screen, and while it
// runs, for the question "De tijd is om".
export type RoundDrawnTime = {
	// The seconds since the start; when the time ran out, the time the round had, however long the host then took to
	// say how it ended.
	seconds: number;
	// Whether the time ran out. Never before the start or without a limit.
	isTimeUp: boolean;
};

export const getDrawnTime = (round: PictionaryRound, roundSeconds: number, now: number): RoundDrawnTime => {
	const elapsedSeconds = getElapsedSeconds(round, now);
	const totalSeconds = roundSeconds + round.extraSeconds;

	if (round.hasNoLimit || elapsedSeconds < totalSeconds) {
		return {
			seconds: elapsedSeconds,
			isTimeUp: false,
		};
	}

	return {
		seconds: totalSeconds,
		isTimeUp: true,
	};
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
