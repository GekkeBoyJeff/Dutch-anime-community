// What: Anime Pictionary's settings on this device: the time per round, where the player draws, and the event on the last
// screen.
// Why: they hold for everyone who plays that day, so they stay on the device (localStorage) from player to player and
// through a reload.
// Use: const settings = loadPictionarySettings(); savePictionarySettings({ ...settings, roundSeconds: 90 });

// Where the player draws: on paper or a board the audience sees, or on this device's screen, with the drawing on a
// second window for the audience.
export type DrawingPlace = 'paper' | 'screen';

const STORAGE_KEY = 'dac-pictionary:settings';

// The times per round a host can choose, in seconds.
export const ROUND_SECONDS = [30, 45, 60, 90, 120];

export type PictionarySettings = {
	// The seconds every player gets to draw, one of ROUND_SECONDS.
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

// The saved settings, each one that is missing or not valid at its default. There is no window while the page is
// rendered for the static export.
export const loadPictionarySettings = (): PictionarySettings => {
	if (typeof window === 'undefined') {
		return DEFAULT_SETTINGS;
	}

	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<PictionarySettings>;
		const roundSeconds = ROUND_SECONDS.find((seconds) => seconds === saved.roundSeconds);

		return {
			roundSeconds: roundSeconds ?? DEFAULT_SETTINGS.roundSeconds,
			drawingPlace: saved.drawingPlace === 'screen' ? 'screen' : 'paper',
			eventId: typeof saved.eventId === 'number' ? saved.eventId : null,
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
