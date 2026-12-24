'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { getDutchDay } from '@/lib/formatDates';
import PictionaryPublicScreen from '@/modules/pictionary/components/PictionaryPublicScreen/PictionaryPublicScreen';
import { todayRoundsQuery } from '@/modules/pictionary/data/todayRounds';
import { useReceivePublicScreen } from '@/modules/pictionary/hooks/useReceivePublicScreen';
import { useRoundNow } from '@/modules/pictionary/hooks/useRoundNow';

/**
 * PictionaryScreenPage is "Publieksscherm", at /dashboard/apps/pictionary/scherm/: the second window of Anime
 * Pictionary, which the host drags to the beamer. It shows the audience only what they may see: "Raad mee!" with
 * today's drawings between rounds, the round's clock with the drawing as it is made, and the answer once the round
 * ended; never the hints before that. The game in the other window tells it what to show, and the screen counts the
 * round's clock itself.
 */
const PictionaryScreenPage = () => {
	// Today's rounds, which the game keeps on this device: both windows are of one browser, so they read the same rounds.
	const todayRounds = useQuery(todayRoundsQuery(getDutchDay(new Date())));
	// The query loads once per opening and only the game adds to the rounds, so the screen reads them again after each
	// round.
	const { state, live, isConnected, hasGameLeft } = useReceivePublicScreen(() => void todayRounds.refetch());
	const now = useRoundNow(state.phase === 'drawing' ? state.round.startedAt : null);
	const [isFullScreen, setIsFullScreen] = useState(false);

	useEffect(() => {
		const handleFullScreenChange = () => setIsFullScreen(Boolean(document.fullscreenElement));

		document.addEventListener('fullscreenchange', handleFullScreenChange);

		return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
	}, []);

	// The browser allows full screen only after a press, so it is a button. A refused request leaves the window as it
	// is, with the button still there.
	const handleFullScreen = () => document.documentElement.requestFullscreen().catch(() => undefined);

	return (
		<PictionaryPublicScreen
			state={state}
			live={live}
			now={now}
			todayDrawings={todayRounds.data ?? []}
			isConnected={isConnected}
			hasGameLeft={hasGameLeft}
			isFullScreen={isFullScreen}
			onFullScreen={handleFullScreen}
		/>
	);
};

export default PictionaryScreenPage;
