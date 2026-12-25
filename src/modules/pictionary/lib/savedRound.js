// What: the round on stage, kept for this tab: the anime, or that the player draws one of their own without a card, the
// hints drawn, its number of the day, when the time started and the time added, and the seconds left or used; and how a
// round as it ended (EndedRound) reads in words, in the tone of its tag and in the day of DAC's stamp.
// Why: on stage a bumped laptop can reload the page in the middle of a round; the drawer must come back to the same
// anime and hints with the time that was left and the same number, not a fresh minute. sessionStorage survives a
// reload and ends with the tab, so leaving the stage ends the round. (The hints themselves need no saving: they come
// out the same every time.)
// Use: saveRound(round) after every change, loadRound() when the page opens, clearRound() when the round ends;
// getRoundClock(round, settings.roundSeconds, now) for what a clock shows, as formatRoundTime(clock.seconds);
// getDrawnTime(round, settings.roundSeconds, now) for whether the time ran out and how long it was drawn when it ends;
// <Button {...ADD_TIME_BUTTON} onClick={() => onRoundChange(addSeconds(round, roundSeconds, ADD_SECONDS, Date.now()))} />.

import { formatDateTitle } from '@/lib/formatDates';

const STORAGE_KEY = 'dac-pictionary:round';

// The time the "+ 30 sec" button beside the clock adds.
export const ADD_SECONDS = 30;

// The words and icon of that button, the same beside the clock in the bar and under the clock on paper.
export const ADD_TIME_BUTTON = {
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

// Safari's private mode and locked-down browsers can throw on any sessionStorage call, and the round must still work;
// then it lives here for as long as the page is open.
let memoryRound = null;

// Whether a stored value is a round: one round, from the anime the player chose until the host says how it ended.
const isRound = (round) => {
	const hasNumber = round?.number === null || typeof round?.number === 'number';

	if (typeof round?.isOwnIdea !== 'boolean') {
		return false;
	}

	// Only a round without a card may be without an anime.
	const hasAnime = typeof round.malId === 'number' || (round.isOwnIdea && round.malId === null);

	return hasAnime && Array.isArray(round.drawnHints) && hasNumber && typeof round.extraSeconds === 'number';
};

// The round of this tab, or null. There is no window while the page is rendered for the static export.
export const loadRound = () => {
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
		const parsed = JSON.parse(raw ?? 'null');

		return isRound(parsed) ? parsed : null;
	} catch {
		return null;
	}
};

// round.isOwnIdea: Whether the player draws an anime they chose themselves, without a card and without hints ("Zelf
//   bedacht").
// round.malId: The MAL id of the anime: the card's, or in a round without a card the one the player named; null while
//   they have named none, which they may also do after the round.
// round.drawnHints: The hints opened, by their place (0 to 2), in the order they were opened: the first is the one the
//   player draws, the others are drawn as well. Empty until the player opens one, and always in a round without a card.
// round.number: Its number of the day on this device ("Ronde 12"), given when the time starts: the rounds kept today
//   plus one. Null until "Start de tijd".
// round.startedAt: When the time started, in milliseconds; null until "Start de tijd".
// round.extraSeconds: The seconds the host added on top of the time per round.
// round.hasNoLimit: Whether the host took the limit off with "Geen limiet".
export const saveRound = (round) => {
	memoryRound = JSON.stringify(round);

	try {
		sessionStorage.setItem(STORAGE_KEY, memoryRound);
	} catch {
		// Kept in memory above, which is enough for this tab's round.
	}
};

export const clearRound = () => {
	memoryRound = null;

	try {
		sessionStorage.removeItem(STORAGE_KEY);
	} catch {
		// Nothing was stored there.
	}
};

// The seconds from the start until `now` (in milliseconds); 0 before the start.
const getElapsedSeconds = (round, now) => {
	if (round.startedAt === null) {
		return 0;
	}

	return Math.max(0, Math.floor((now - round.startedAt) / 1000));
};

// The seconds left at `now`: all of them before the start, 0 once the time is up.
const getRemainingSeconds = (round, roundSeconds, now) => {
	const totalSeconds = roundSeconds + round.extraSeconds;

	return Math.max(0, totalSeconds - getElapsedSeconds(round, now));
};

// The clock of the round at `now`: the time left, how much of the whole time that is, and whether it is ending; without
// a limit the time drawn so far, counting up. The bar and the paper show the same clock.
// returns.seconds: The seconds it shows: those left, or without a limit those drawn so far.
// returns.left: How much of the time is left, from 1 (all of it) to 0. Without a limit there is none.
// returns.isEnding: Whether the time is in its last ENDING_SECONDS, or up.
export const getRoundClock = (round, roundSeconds, now) => {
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
// returns.seconds: The seconds since the start; when the time ran out, the time the round had, however long the host
//   then took to say how it ended.
// returns.isTimeUp: Whether the time ran out. Never before the start or without a limit.
export const getDrawnTime = (round, roundSeconds, now) => {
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
export const addSeconds = (round, roundSeconds, seconds, now) => {
	const totalSeconds = Math.max(roundSeconds + round.extraSeconds, getElapsedSeconds(round, now));

	return {
		...round,
		extraSeconds: totalSeconds + seconds - roundSeconds,
	};
};

// Seconds as a clock: 42 as "0:42", 75 as "1:15".
export const formatRoundTime = (seconds) => {
	const minutes = Math.floor(seconds / 60);
	const restSeconds = String(seconds % 60).padStart(2, '0');

	return `${minutes}:${restSeconds}`;
};

// The day a round ended, as DAC's stamp shows it, with a capital: "Zaterdag 21 november 2026".
export const getRoundDay = (round) => formatDateTitle(round.endedAt, 'weekdayDayWithYear');

// How a round ended, as the last screen, the "Publieksscherm" and the saved picture say it: "Geraden in 0:42", or
// "Niet geraden" when nobody guessed it.
export const formatRoundOutcome = (guessedAfterSeconds) => {
	if (guessedAfterSeconds === null) {
		return 'Niet geraden';
	}

	return `Geraden in ${formatRoundTime(guessedAfterSeconds)}`;
};

// The tone of the tag that says how a round ended: green when it was guessed, plain when it was not.
export const getRoundOutcomeTone = (guessedAfterSeconds) => {
	if (guessedAfterSeconds === null) {
		return 'default';
	}

	return 'good';
};
