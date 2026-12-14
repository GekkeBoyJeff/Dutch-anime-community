// What: keeps the "Publieksscherm" up to date from the game: sends what the audience sees whenever it changes and the
// line being drawn as it grows, and says whether the screen answers.
// Why: the host drags the "Publieksscherm" to the beamer; the game must show whether it is connected (the pill in the
// bar) and a screen opened later must catch up at once.
// Use: const isConnected = useSendPublicScreen(state, live, settings.drawingPlace === 'screen');

import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { HEARTBEAT_MS, PUBLIC_SCREEN_CHANNEL, SILENCE_MS } from '@/lib/pictionary/publicScreen';
import type { PublicScreenMessage, PublicScreenState } from '@/lib/pictionary/publicScreen';
import type { DrawingStroke } from '@/lib/pictionary/renderDrawing';

export const useSendPublicScreen = (state: PublicScreenState, live: DrawingStroke | null, isEnabled: boolean): boolean => {
	const channelRef = useRef<BroadcastChannel | null>(null);
	// When the screen last answered. A ref, and the connection a boolean, so the page renders only when it flips.
	const lastAnswerAtRef = useRef(0);
	const [isConnected, setIsConnected] = useState(false);
	// An effect event reads the latest state when a screen asks for it, without opening the channel again.
	const getState = useEffectEvent(() => state);

	useEffect(() => {
		if (!isEnabled) {
			return undefined;
		}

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
	}, [isEnabled]);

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

	return isEnabled && isConnected;
};
