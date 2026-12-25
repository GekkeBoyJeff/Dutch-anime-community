// What: the round of Anime Pictionary on stage, how the last one ended, the drawing made in it and the time its clock
// is read at, with what the player and the host do to them: choose an anime or draw one of their own without a card,
// open a hint, start, stop, end, name the anime of a round without a card after it ended, and go back to choosing.
// Why: the round is kept in the tab (savedRound.ts), so a laptop that reloads in the middle of a round comes back to it;
// every change goes through here, so the tab's copy and the screen never differ. A round ends here, so the last
// screen, the "Publieksscherm", the saved picture and today's rounds show the same ending.
// Use: const { round, result, drawing, now, changeDrawing, changeRound, choose, chooseOwnIdea, start, stop, end,
// nameResultAnime, clearResult } = usePictionaryRound(); start(number) with the round's number of the day,
// end(isGuessed, drawnTime, anime) with how long it was drawn (getDrawnTime) and its anime, which returns the round as
// it ended; nameResultAnime(anime) returns it with that anime.

import { useState } from 'react';

import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { EndedRound } from '@/modules/pictionary/data/todayRounds';
import { useRoundNow } from '@/modules/pictionary/hooks/useRoundNow';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import { EMPTY_DRAWING } from '@/modules/pictionary/lib/renderDrawing';
import { clearRound, loadRound, OWN_IDEA_TITLE, saveRound } from '@/modules/pictionary/lib/savedRound';
import type { PictionaryRound, RoundDrawnTime } from '@/modules/pictionary/lib/savedRound';

export const usePictionaryRound = () => {
	const [round, setRound] = useState<PictionaryRound | null>(loadRound);
	const [result, setResult] = useState<EndedRound | null>(null);
	const [drawing, setDrawing] = useState<PictionaryDrawing>(EMPTY_DRAWING);
	// The time the round's clock is read at, in the bar and on paper alike.
	const now = useRoundNow(round?.startedAt ?? null);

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

	// Only a round whose time runs can end; it is numbered when its time starts. A guess took as long as the round was
	// drawn, so one called after the time ran out took the round's time. It ends with the anime on screen: a round
	// without a card whose anime is not named, or not loaded again after a reload, goes by "Zelf bedacht".
	const end = (isGuessed: boolean, drawnTime: RoundDrawnTime, anime: CatalogAnime | undefined): EndedRound | null => {
		if (!round || round.number === null) {
			return null;
		}

		const guessedAfterSeconds = isGuessed ? drawnTime.seconds : null;
		const endedRound: EndedRound = {
			number: round.number,
			isOwnIdea: round.isOwnIdea,
			malId: anime?.mal_id ?? null,
			title: anime ? getDisplayTitle(anime) : OWN_IDEA_TITLE,
			picture: anime?.picture ?? null,
			drawnHints: round.drawnHints,
			guessedAfterSeconds,
			drawnSeconds: drawnTime.seconds,
			isTimeUp: guessedAfterSeconds === null && drawnTime.isTimeUp,
			endedAt: new Date(),
		};

		clearRound();
		setResult(endedRound);
		setRound(null);

		return endedRound;
	};

	// The anime of a round without a card, named after it ended, for the last screen and the "Publieksscherm".
	const nameResultAnime = (anime: CatalogAnime): EndedRound | null => {
		if (!result) {
			return null;
		}

		const namedRound: EndedRound = {
			...result,
			malId: anime.mal_id,
			title: getDisplayTitle(anime),
			picture: anime.picture,
		};

		setResult(namedRound);

		return namedRound;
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
