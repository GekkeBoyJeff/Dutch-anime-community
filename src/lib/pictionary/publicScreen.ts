// What: the messages between Anime Pictionary and its "Publieksscherm", the second window that shows the audience only
// the drawing, what the pill in the bar says about it, and opening that window.
// Why: the two windows of one browser talk over a BroadcastChannel: no server, and it keeps working when the internet
// at a convention drops. Each side says every HEARTBEAT_MS that it is still there.
// Use: const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL); channel.postMessage({ type: 'ping' });
// openPublicScreen() from a button; getScreenStatus(isSending, isConnected, state, round) for the pill.

import { PICTIONARY_SCREEN_URL } from '@/lib/pictionary/buildPictionaryUrls';
import type { RoundAnswer } from '@/lib/pictionary/formatRoundOutcome';
import type { DrawingStroke, PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import type { PictionaryRound } from '@/lib/pictionary/savedRound';
import type { PublicScreenStatus } from '@/materials/dashboard/pictionary/PictionaryBar/PictionaryBar';

export const PUBLIC_SCREEN_CHANNEL = 'dac-pictionary-screen';

// The window's name, so a second "Openen" brings the open window to the front instead of opening another.
const PUBLIC_SCREEN_WINDOW = 'dac-pictionary-screen';

// How often each side says it is still there, and after how long without a word the other counts as gone.
export const HEARTBEAT_MS = 1000;
export const SILENCE_MS = 3500;

// What the audience sees: waiting between rounds, the drawing as it is made, or the answer with the drawing.
export type PublicScreenState =
	| {
		phase: 'waiting';
	}
	| {
		phase: 'drawing';
		drawing: PictionaryDrawing;
	}
	| {
		phase: 'answer';
		drawing: PictionaryDrawing;
		answer: RoundAnswer;
	};

// From the game: 'state' when what the audience sees changes, 'live' for the line being drawn, 'ping' every heartbeat
// and 'closed' when its window closes. From the screen: 'hello' when it opens, to ask for the state, and 'pong' to
// answer a ping.
export type PublicScreenMessage =
	| {
		type: 'state';
		state: PublicScreenState;
	}
	| {
		type: 'live';
		live: DrawingStroke | null;
	}
	| {
		type: 'ping' | 'closed' | 'hello' | 'pong';
	};

export const openPublicScreen = (): void => {
	window.open(PICTIONARY_SCREEN_URL, PUBLIC_SCREEN_WINDOW, 'popup,width=1280,height=720');
};

// What the pill in the bar says about the "Publieksscherm": nothing while the game sends it nothing (drawing on
// paper), whether one answers, and once it does, what it shows: the wait between rounds or for the chosen round's
// time, the drawing, or the answer. The library sends the wait, with no round.
export const getScreenStatus = (
	isSending: boolean,
	isConnected: boolean,
	screenState: PublicScreenState,
	round: PictionaryRound | null,
): PublicScreenStatus | undefined => {
	if (!isSending) {
		return undefined;
	}

	if (!isConnected) {
		return 'closed';
	}

	if (screenState.phase === 'answer') {
		return 'answer';
	}

	if (screenState.phase === 'drawing') {
		return 'drawing';
	}

	return round ? 'chosen' : 'connected';
};
