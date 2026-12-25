// What: the messages between Anime Pictionary and its "Publieksscherm", the second window that shows the audience the
// round without its hints: its clock and the drawing, and once it ended the answer; what the pill in the bar says about
// it, and opening that window.
// Why: the two windows of one browser talk over a BroadcastChannel: no server, and it keeps working when the internet
// at a convention drops. Each side says every HEARTBEAT_MS that it is still there.
// Use: const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL); channel.postMessage({ type: 'ping' });
// openPublicScreen() from a button; getScreenStatus(isConnected, state, round) for the pill.

import { PICTIONARY_SCREEN_URL } from '@/lib/urls/buildPictionaryUrls';

// The messages on the channel, by their type. From the game: 'state' when what the audience sees changes, 'live' for
// the line being drawn, 'ping' every heartbeat and 'closed' when its window closes. From the screen: 'hello' when it
// opens, to ask for the state, and 'pong' to answer a ping.
// What the audience sees, the state, by its phase: the wait between rounds ('waiting', with eventName, the event in
// DAC's stamp, shown in the corner: none when no event is chosen, or from the library, which sends the wait without
// one), the round while its time runs ('drawing': round, roundSeconds, drawing), or how it ended ('answer': drawing,
// round, eventName, drawnHints). The drawing is the one made on the game's screen, without the line being drawn, which
// travels apart; null when the player draws on paper.
export const PUBLIC_SCREEN_CHANNEL = 'dac-pictionary-screen';

// The window's name, so a second "Openen" brings the open window to the front instead of opening another.
const PUBLIC_SCREEN_WINDOW = 'dac-pictionary-screen';

// How often each side says it is still there, and after how long without a word the other counts as gone.
export const HEARTBEAT_MS = 1000;
export const SILENCE_MS = 3500;

export const openPublicScreen = () => {
	window.open(PICTIONARY_SCREEN_URL, PUBLIC_SCREEN_WINDOW, 'popup,width=1280,height=720');
};

// What the pill in the bar says about the "Publieksscherm": whether one answers, and once it does, what it shows: the
// wait between rounds or for the chosen round's time, the round, or the answer. The library sends the wait, with no
// round.
export const getScreenStatus = (isConnected, screenState, round) => {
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
