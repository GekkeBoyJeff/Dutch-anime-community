// What: keeps the "Publieksscherm" on the wait between rounds while a page of Anime Pictionary without a round is open
// (the library, one anime's hints), and gives that page's bar its pill and what tapping the pill does.
// Why: the audience's screen stays connected while someone writes hints, and every such page shows it the same way. As
// in the game, the screen is only sent anything while the drawing is on this screen (the settings).
// Use: const screen = useWaitingPublicScreen();
// <PictionaryBar action={…} screenStatus={screen.status} onScreenOpen={screen.onOpen} />

import { useState } from 'react';

import { useSendPublicScreen } from '@/hooks/pictionary/useSendPublicScreen';
import { loadPictionarySettings } from '@/lib/pictionary/pictionarySettings';
import { getScreenStatus, openPublicScreen } from '@/lib/pictionary/publicScreen';
import type { PublicScreenState } from '@/lib/pictionary/publicScreen';

// What the "Publieksscherm" shows while such a page is open: the wait between rounds.
const WAITING_SCREEN: PublicScreenState = { phase: 'waiting' };

export const useWaitingPublicScreen = () => {
	const [settings] = useState(loadPictionarySettings);
	const isDrawingOnScreen = settings.drawingPlace === 'screen';
	const isConnected = useSendPublicScreen(WAITING_SCREEN, null, isDrawingOnScreen);

	return {
		status: getScreenStatus(isDrawingOnScreen, isConnected, WAITING_SCREEN, null),
		onOpen: isDrawingOnScreen ? openPublicScreen : undefined,
	};
};
