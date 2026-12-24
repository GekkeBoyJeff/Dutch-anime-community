// What: keeps the "Publieksscherm" up to date from the game: sends what the audience sees whenever it changes and the
// line being drawn as it grows, and says whether the screen answers; and the wait between rounds while a page
// without a round is open.
// Why: the host drags the "Publieksscherm" to the beamer; the game must show whether it is connected (the pill in the
// bar) and a screen opened later must catch up at once.
// Use: const isConnected = useSendPublicScreen(state, live);

import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { getScreenStatus, HEARTBEAT_MS, openPublicScreen, PUBLIC_SCREEN_CHANNEL, SILENCE_MS } from '@/modules/pictionary/lib/publicScreen';
import type { PublicScreenMessage, PublicScreenState } from '@/modules/pictionary/lib/publicScreen';
import type { DrawingStroke } from '@/modules/pictionary/lib/renderDrawing';

export const useSendPublicScreen = (state: PublicScreenState, live: DrawingStroke | null): boolean => {
	const channelRef = useRef<BroadcastChannel | null>(null);
	// When the screen last answered. A ref, and the connection a boolean, so the page renders only when it flips.
	const lastAnswerAtRef = useRef(0);
	const [isConnected, setIsConnected] = useState(false);
	// An effect event reads the latest state when a screen asks for it, without opening the channel again.
	const getState = useEffectEvent(() => state);

	useEffect(() => {
		const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL);
		const send = (message: PublicScreenMessage) => channel.postMessage(message);
		const handleClose = () => send({ type: 'closed' });
		const timer = window.setInterval(() => {
			send({ type: 'ping' });
			setIsConnected(Date.now() - lastAnswerAtRef.current < SILENCE_MS);
		}, HEARTBEAT_MS);

		channel.onmessage = (event: MessageEvent<PublicScreenMessage>) => {
			if (event.data.type === 'hello') {
				send({
					type: 'state',
					state: getState(),
				});
			}

			if (event.data.type === 'hello' || event.data.type === 'pong') {
				lastAnswerAtRef.current = Date.now();
				setIsConnected(true);
			}
		};
		// A screen that is open answers this first ping at once, so the pill says it is connected without waiting a
		// heartbeat.
		send({ type: 'ping' });
		channelRef.current = channel;
		window.addEventListener('pagehide', handleClose);

		return () => {
			window.clearInterval(timer);
			window.removeEventListener('pagehide', handleClose);
			channel.close();
			channelRef.current = null;
		};
	}, []);

	useEffect(() => {
		channelRef.current?.postMessage({
			type: 'state',
			state,
		} satisfies PublicScreenMessage);
	}, [state]);

	useEffect(() => {
		channelRef.current?.postMessage({
			type: 'live',
			live,
		} satisfies PublicScreenMessage);
	}, [live]);

	return isConnected;
};

// What the "Publieksscherm" shows while such a page is open: the wait between rounds.
const WAITING_SCREEN: PublicScreenState = { phase: 'waiting' };

// Keeps the "Publieksscherm" on the wait between rounds while a page of Anime Pictionary without a round is open
// (the library, one anime's hints), and gives that page's bar its pill and what tapping the pill does. The audience's
// screen stays connected while someone writes hints, and every such page shows it the same way. As in the game, the
// screen is kept up to date whether the player draws on this screen or on paper.
export const useWaitingPublicScreen = () => {
	const isConnected = useSendPublicScreen(WAITING_SCREEN, null);

	return {
		status: getScreenStatus(isConnected, WAITING_SCREEN, null),
		onOpen: openPublicScreen,
	};
};
