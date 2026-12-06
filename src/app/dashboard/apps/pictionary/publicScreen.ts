// What: the messages between Anime Pictionary and its publieksscherm, the second window that shows the audience only
// the drawing, and opening that window.
// Why: the two windows of one browser talk over a BroadcastChannel: no server, and it keeps working when the internet
// at a convention drops. Each side says every HEARTBEAT_MS that it is still there.
// Use: const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL); channel.postMessage({ type: 'ping' });
// openPublicScreen() from a button.

import type { DrawingStroke, PictionaryDrawing } from './renderDrawing';

export const PUBLIC_SCREEN_CHANNEL = 'dac-pictionary-screen';

const PUBLIC_SCREEN_URL = '/dashboard/apps/pictionary/scherm/';
// The window's name, so a second "Openen" brings the open window to the front instead of opening another.
const PUBLIC_SCREEN_WINDOW = 'dac-pictionary-screen';

// How often each side says it is still there, and after how long without a word the other counts as gone.
export const HEARTBEAT_MS = 1000;
export const SILENCE_MS = 3500;

// The answer the audience sees when a round ends.
export type PublicScreenAnswer = {
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	eventName: string | null;
	// The day, as the stamp shows it: "Zaterdag 21 november 2026".
	day: string;
};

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
		answer: PublicScreenAnswer;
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
	window.open(PUBLIC_SCREEN_URL, PUBLIC_SCREEN_WINDOW, 'popup,width=1280,height=720');
};
