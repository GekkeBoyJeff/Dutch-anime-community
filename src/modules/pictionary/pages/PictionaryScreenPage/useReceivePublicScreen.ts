// What: the "Publieksscherm"'s side of its channel with the game: what the audience sees now, the line being drawn,
// whether the game answers, and whether it was there and is gone; and a call when today's rounds changed.
// Why: the game in the other window tells the screen what to show (useSendPublicScreen is its side). The screen asks for
// the state as it opens, answers every ping, and counts the game as gone after SILENCE_MS without one. The game keeps a
// round in today's rounds on the device as it ends; once the screen goes from the answer back to the wait, that round is
// kept, so the screen can read today's rounds again.
// Use: const { state, live, isConnected, hasGameLeft } = useReceivePublicScreen(() => todayRounds.refetch());

import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { HEARTBEAT_MS, PUBLIC_SCREEN_CHANNEL, SILENCE_MS } from '@/modules/pictionary/lib/publicScreen';
import type { PublicScreenMessage, PublicScreenState } from '@/modules/pictionary/lib/publicScreen';
import type { DrawingStroke } from '@/modules/pictionary/lib/renderDrawing';

export const useReceivePublicScreen = (onRoundsChange: () => void) => {
	// Until the game says otherwise, the audience waits for the next round.
	const [state, setState] = useState<PublicScreenState>({ phase: 'waiting' });
	const [live, setLive] = useState<DrawingStroke | null>(null);
	// When the game last said it was there. A ref, and the connection a boolean, so the page renders only when it flips.
	const lastPingAtRef = useRef(0);
	const [isConnected, setIsConnected] = useState(false);
	const [hasHeardGame, setHasHeardGame] = useState(false);
	// What the screen showed before the last state, to tell the wait after an answer from the wait before a round.
	const phaseRef = useRef<PublicScreenState['phase']>('waiting');
	// An effect event calls the latest callback without opening the channel again.
	const handleRoundsChange = useEffectEvent(onRoundsChange);

	useEffect(() => {
		const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL);
		const timer = window.setInterval(() => {
			setIsConnected((wasConnected) => wasConnected && Date.now() - lastPingAtRef.current < SILENCE_MS);
		}, HEARTBEAT_MS);

		channel.onmessage = (event: MessageEvent<PublicScreenMessage>) => {
			const message = event.data;

			if (message.type === 'state') {
				if (message.state.phase === 'waiting' && phaseRef.current === 'answer') {
					handleRoundsChange();
				}

				phaseRef.current = message.state.phase;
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
