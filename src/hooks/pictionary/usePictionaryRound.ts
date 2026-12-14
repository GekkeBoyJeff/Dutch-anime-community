// What: the round of Anime Pictionary on stage, how the last one ended, the drawing made in it and the time its clock
// is read at, with what the player and the host do to them: choose an anime or draw one of their own without a card,
// open a hint, start, stop, end, name the anime of a round without a card after it ended, and go back to choosing.
// Why: the round is kept in the tab (savedRound.ts), so a laptop that reloads in the middle of a round comes back to it;
// every change goes through here, so the tab's copy and the screen never differ.
// Use: const { round, result, drawing, now, changeDrawing, changeRound, choose, chooseOwnIdea, start, stop, end,
// nameResultAnime, clearResult } = usePictionaryRound(); start(number) with the round's number of the day,
// end(guessedAfterSeconds, drawnTime) with the seconds it took to guess or null, and how long it was drawn
// (getDrawnTime).

import { useEffect, useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { EMPTY_DRAWING } from '@/lib/pictionary/renderDrawing';
import { clearRound, loadRound, saveRound } from '@/lib/pictionary/savedRound';
import type { PictionaryRound, RoundDrawnTime } from '@/lib/pictionary/savedRound';

// A round that ended, for the last screen.
export type PictionaryResult = {
	// Whether the player drew an anime of their own, without a card.
	isOwnIdea: boolean;
	// The MAL id of the anime; null for a round without a card whose anime the player has not named yet.
	malId: number | null;
	// Its number of the day on this device.
	number: number;
	drawnHints: number[];
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The seconds it was drawn: until it was guessed or ended, and when the time ran out first, the time it had.
	drawnSeconds: number;
	// Whether nobody guessed it before the time ran out ("Tijd op").
	isTimeUp: boolean;
	// When it ended, for the day in DAC's stamp.
	endedAt: Date;
};

// How often the clock is read while the time runs; more often than once a second, so a second never shows late.
const TICK_MS = 250;

export const usePictionaryRound = () => {
	const [round, setRound] = useState<PictionaryRound | null>(loadRound);
	const [result, setResult] = useState<PictionaryResult | null>(null);
	const [drawing, setDrawing] = useState<PictionaryDrawing>(EMPTY_DRAWING);
	// The time the round's clock is read at, in the bar and on paper alike, in milliseconds as Date.now() gives it.
	const [now, setNow] = useState(Date.now);
	const startedAt = round?.startedAt ?? null;

	useEffect(() => {
		if (startedAt === null) {
			return undefined;
		}

		const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);

		return () => window.clearInterval(timer);
	}, [startedAt]);

	const changeRound = (nextRound: PictionaryRound) => {
		saveRound(nextRound);
		setRound(nextRound);
	};

	const choose = (anime: CatalogAnime) => {
		changeRound({
			isOwnIdea: false,
			malId: anime.mal_id,
			drawnHints: [],
			number: null,
			startedAt: null,
			extraSeconds: 0,
			hasNoLimit: false,
		});
		setDrawing(EMPTY_DRAWING);
	};

	// A round without a card and without hints: the player draws an anime they chose themselves, and may name it during
	// the round or after it.
	const chooseOwnIdea = () => {
		changeRound({
			isOwnIdea: true,
			malId: null,
			drawnHints: [],
			number: null,
			startedAt: null,
			extraSeconds: 0,
			hasNoLimit: false,
		});
		setDrawing(EMPTY_DRAWING);
	};

	// The time starts, with the hint the player opened or their own idea, and the round gets its number of the day.
	const start = (number: number) => {
		if (round) {
			changeRound({
				...round,
				number,
				startedAt: Date.now(),
			});
		}
	};

	// The stack keeps the same anime on top, so the player can choose it again.
	const stop = () => {
		clearRound();
		setRound(null);
	};

	// Only a round whose time runs can end; it is numbered when its time starts.
	const end = (guessedAfterSeconds: number | null, drawnTime: RoundDrawnTime) => {
		if (!round || round.number === null) {
			return;
		}

		clearRound();
		setResult({
			isOwnIdea: round.isOwnIdea,
			malId: round.malId,
			number: round.number,
			drawnHints: round.drawnHints,
			guessedAfterSeconds,
			drawnSeconds: drawnTime.seconds,
			isTimeUp: guessedAfterSeconds === null && drawnTime.isTimeUp,
			endedAt: new Date(),
		});
		setRound(null);
	};

	// The anime of a round without a card, named after it ended.
	const nameResultAnime = (malId: number) => {
		setResult((current) => current && {
			...current,
			malId,
		});
	};

	// Back to choosing, with a clean sheet.
	const clearResult = () => {
		setResult(null);
		setDrawing(EMPTY_DRAWING);
	};

	return {
		round,
		result,
		drawing,
		now,
		changeDrawing: setDrawing,
		changeRound,
		choose,
		chooseOwnIdea,
		start,
		stop,
		end,
		nameResultAnime,
		clearResult,
	};
};
