// What: the time a round of Anime Pictionary's clock is read at, in milliseconds as Date.now() gives it, renewed four
// times a second while the round's time runs.
// Why: the game and its "Publieksscherm" each count the clock from when the time started (getRoundClock), so both read
// the time the same way and show the same second; before the start, or without a round, nothing needs renewing.
// Use: const now = useRoundNow(round?.startedAt ?? null); getRoundClock(round, roundSeconds, now)

import { useEffect, useState } from 'react';

// How often the clock is read while the time runs; more often than once a second, so a second never shows late.
const TICK_MS = 250;

export const useRoundNow = (startedAt: number | null): number => {
	const [now, setNow] = useState(Date.now);

	useEffect(() => {
		if (startedAt === null) {
			return undefined;
		}

		const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);

		return () => window.clearInterval(timer);
	}, [startedAt]);

	return now;
};
