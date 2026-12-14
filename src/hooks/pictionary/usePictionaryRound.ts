// What: the round of Anime Pictionary on stage, how the last one ended, the drawing made in it and the time its clock
// is read at, with what the player and the host do to them: choose an anime, pick a hint, start, stop, end, and go back
// to choosing.
// Why: the round is kept in the tab (savedRound.ts), so a laptop that reloads in the middle of a round comes back to it;
// every change goes through here, so the tab's copy and the screen never differ.
// Use: const { round, result, drawing, now, changeDrawing, changeRound, choose, start, stop, end, clearResult } =
// usePictionaryRound();

import { useEffect, useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { EMPTY_DRAWING } from '@/lib/pictionary/renderDrawing';
import { clearRound, loadRound, saveRound } from '@/lib/pictionary/savedRound';
import type { PictionaryRound } from '@/lib/pictionary/savedRound';

// A round that ended, for the last screen.
export type PictionaryResult = {
	malId: number;
	drawnHints: number[];
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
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
			malId: anime.mal_id,
			drawnHints: [],
			startedAt: null,
			extraSeconds: 0,
			hasNoLimit: false,
		});
		setDrawing(EMPTY_DRAWING);
	};

	const start = (hintIndex: number | null) => {
		if (round) {
			changeRound({
				...round,
				drawnHints: hintIndex === null ? [] : [hintIndex],
				startedAt: Date.now(),
			});
		}
	};

	// The stack keeps the same anime on top, so the player can choose it again.
	const stop = () => {
		clearRound();
		setRound(null);
	};

	const end = (guessedAfterSeconds: number | null) => {
		if (!round) {
			return;
		}

		clearRound();
		setResult({
			malId: round.malId,
			drawnHints: round.drawnHints,
			guessedAfterSeconds,
			endedAt: new Date(),
		});
		setRound(null);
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
		start,
		stop,
		end,
		clearResult,
	};
};
