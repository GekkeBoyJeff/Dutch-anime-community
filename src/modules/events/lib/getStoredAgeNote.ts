// What: the age an event is for as it is stored and shown under "Goed om te weten" ("18+"), and the age that means it is
// for everyone.
// Why: the form stores it, and the preview and the check beside the form show it the way the event's page will.
// Use: getStoredAgeNote(draft)

import type { EventDraft } from '@/modules/events/data/eventDraft';

// Everyone at DAC is 16 or older, so an event for everyone is for 16 and up, and the event's page names no age.
export const EVERYONE_AGE = 16;

// Null for an event for everyone, and while the age is still being typed.
export const getStoredAgeNote = ({ minimumAge }: Pick<EventDraft, 'minimumAge'>): string | null => {
	if (minimumAge === null || minimumAge <= EVERYONE_AGE) {
		return null;
	}

	return `${minimumAge}+`;
};
