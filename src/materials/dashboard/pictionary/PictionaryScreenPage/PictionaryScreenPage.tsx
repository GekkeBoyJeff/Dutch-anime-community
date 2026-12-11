'use client';

// PictionaryScreenPage is "Publieksscherm", at /dashboard/apps/pictionary/scherm/: the second window of Anime
// Pictionary, which the host drags to the beamer. It shows the audience only what they may see: "Raad de anime!"
// between rounds, the drawing as it is made, and the answer with DAC's stamp; never the hints. The game in the other
// window tells it what to show.

import { useEffect, useState } from 'react';

import { useReceivePublicScreen } from '@/hooks/pictionary/useReceivePublicScreen';
import PictionaryPublicScreen from '@/materials/dashboard/pictionary/PictionaryPublicScreen/PictionaryPublicScreen';

const PictionaryScreenPage = () => {
	const { state, live, isConnected, hasGameLeft } = useReceivePublicScreen();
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
			isConnected={isConnected}
			hasGameLeft={hasGameLeft}
			isFullScreen={isFullScreen}
			onFullScreen={handleFullScreen}
		/>
	);
};

export default PictionaryScreenPage;
