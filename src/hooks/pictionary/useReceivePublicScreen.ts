// What: the "Publieksscherm"'s side of its channel with the game: what the audience sees now, the line being drawn,
// whether the game answers, and whether it was there and is gone.
// Why: the game in the other window tells the screen what to show (useSendPublicScreen is its side). The screen asks for
// the state as it opens, answers every ping, and counts the game as gone after SILENCE_MS without one.
// Use: const { state, live, isConnected, hasGameLeft } = useReceivePublicScreen();

import { useEffect, useRef, useState } from 'react';

import { HEARTBEAT_MS, PUBLIC_SCREEN_CHANNEL, SILENCE_MS } from '@/lib/pictionary/publicScreen';
import type { PublicScreenMessage, PublicScreenState } from '@/lib/pictionary/publicScreen';
import type { DrawingStroke } from '@/lib/pictionary/renderDrawing';

export const useReceivePublicScreen = () => {
	// Until the game says otherwise, the audience waits for the next round.
	const [state, setState] = useState<PublicScreenState>({ phase: 'waiting' });
	const [live, setLive] = useState<DrawingStroke | null>(null);
	// When the game last said it was there. A ref, and the connection a boolean, so the page renders only when it flips.
	const lastPingAtRef = useRef(0);
	const [isConnected, setIsConnected] = useState(false);
	const [hasHeardGame, setHasHeardGame] = useState(false);

	useEffect(() => {
		const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL);
		const timer = window.setInterval(() => {
			setIsConnected((wasConnected) => wasConnected && Date.now() - lastPingAtRef.current < SILENCE_MS);
		}, HEARTBEAT_MS);

		channel.onmessage = (event: MessageEvent<PublicScreenMessage>) => {
			const message = event.data;

			if (message.type === 'state') {
				setState(message.state);
			}

			if (message.type === 'live') {
				setLive(message.live);
			}

			if (message.type === 'ping') {
				channel.postMessage({ type: 'pong' } satisfies PublicScreenMessage);
				lastPingAtRef.current = Date.now();
				setIsConnected(true);
				setHasHeardGame(true);
			}

			if (message.type === 'closed') {
				setIsConnected(false);
			}
		};
		channel.postMessage({ type: 'hello' } satisfies PublicScreenMessage);

		return () => {
			window.clearInterval(timer);
			channel.close();
		};
	}, []);

	return {
		state,
		live,
		isConnected,
		// The game was there and is gone: its window closed, or it stopped answering.
		hasGameLeft: hasHeardGame && !isConnected,
	};
};
