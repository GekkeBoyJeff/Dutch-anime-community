// What: Anime Pictionary's settings on this device: the time per round, where the player draws, and the event on the last
// screen.
// Why: they hold for everyone who plays that day, so they stay on the device (localStorage) from player to player and
// through a reload.
// Use: const settings = loadPictionarySettings(); savePictionarySettings({ ...settings, roundSeconds: 90 });

// Where the player draws: on paper or a board the audience sees, or on this device's screen, with the drawing on a
// second window for the audience.
export type DrawingPlace = 'paper' | 'screen';

const STORAGE_KEY = 'dac-pictionary:settings';

// The time per round a host can choose, in whole seconds: from a quarter of a minute to ten minutes, in steps of a
// quarter of a minute.
export const MIN_ROUND_SECONDS = 15;
export const MAX_ROUND_SECONDS = 600;
export const ROUND_SECONDS_STEP = 15;

export type PictionarySettings = {
	// The whole seconds every player gets to draw, from MIN_ROUND_SECONDS to MAX_ROUND_SECONDS in steps of
	// ROUND_SECONDS_STEP.
	roundSeconds: number;
	// Where the player draws.
	drawingPlace: DrawingPlace;
	// The id of the event on the last screen, beside DAC's logo; null for today's con, or none when there is none.
	eventId: number | null;
};

const DEFAULT_SETTINGS: PictionarySettings = {
	roundSeconds: 60,
	drawingPlace: 'paper',
	eventId: null,
};

// A saved time per round on the nearest step, between the shortest and the longest time: one saved before the steps
// were a quarter of a minute (65 seconds) becomes 60.
const snapRoundSeconds = (roundSeconds: number): number => {
	const onStep = Math.round(roundSeconds / ROUND_SECONDS_STEP) * ROUND_SECONDS_STEP;

	return Math.min(MAX_ROUND_SECONDS, Math.max(MIN_ROUND_SECONDS, onStep));
};

// The saved settings, each one that is missing or not valid at its default. There is no window while the page is
// rendered for the static export.
export const loadPictionarySettings = (): PictionarySettings => {
	if (typeof window === 'undefined') {
		return DEFAULT_SETTINGS;
	}

	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<PictionarySettings>;
		const savedSeconds = saved.roundSeconds;
		const isSecondsValid = typeof savedSeconds === 'number' && Number.isFinite(savedSeconds);

		return {
			roundSeconds: isSecondsValid ? snapRoundSeconds(savedSeconds) : DEFAULT_SETTINGS.roundSeconds,
			drawingPlace: saved.drawingPlace === 'screen' ? 'screen' : DEFAULT_SETTINGS.drawingPlace,
			eventId: typeof saved.eventId === 'number' ? saved.eventId : DEFAULT_SETTINGS.eventId,
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
};

export const savePictionarySettings = (settings: PictionarySettings): void => {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
	} catch {
		// A private window can refuse storage; the settings then hold until the page closes.
	}
};
