// What: keeps the "Publieksscherm" on the wait between rounds while a page of Anime Pictionary without a round is open
// (the library, one anime's hints), and gives that page's bar its pill and what tapping the pill does.
// Why: the audience's screen stays connected while someone writes hints, and every such page shows it the same way. As
// in the game, the screen is kept up to date whether the player draws on this screen or on paper.
// Use: const screen = useWaitingPublicScreen();
// <PictionaryBar action={…} screenStatus={screen.status} onScreenOpen={screen.onOpen} />

import { useSendPublicScreen } from '@/modules/pictionary/hooks/useSendPublicScreen';
import { getScreenStatus, openPublicScreen } from '@/modules/pictionary/lib/publicScreen';
import type { PublicScreenState } from '@/modules/pictionary/lib/publicScreen';

// What the "Publieksscherm" shows while such a page is open: the wait between rounds.
const WAITING_SCREEN: PublicScreenState = { phase: 'waiting' };

export const useWaitingPublicScreen = () => {
	const isConnected = useSendPublicScreen(WAITING_SCREEN, null);

	return {
		status: getScreenStatus(isConnected, WAITING_SCREEN, null),
		onOpen: openPublicScreen,
	};
};
