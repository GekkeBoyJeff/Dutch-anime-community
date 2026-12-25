// What the forms of an event say: what it still needs before it can be published, who hears it when a published event
// changes, the header of the page that changes it, and the age the form stores.

import { buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { EventDraft } from '@/modules/events/data/eventDraft';
import type { Tables } from '@/types/database.types';

// What is still missing before the event can be published.
export type MissingEventFields = {
	// The name, the date, the time or the place.
	whenAndWhere: boolean;
	// The photo, for a meetup or a con (an online event needs none).
	photo: boolean;
};

// What an event still needs before it can be published: when and where (its name, date, time and place), and for a
// meetup or a con its photo, the first thing people see in the agenda. An online event without a photo shows Amelia.
// The plan form keeps "Publiceren" closed until it is all there and says what is missing; the page of a saved draft
// reads its row as the form would hold it (toEventDraft) and asks the same.
export const findMissingEventFields = (draft: EventDraft): MissingEventFields => ({
	whenAndWhere: !draft.name.trim() || !draft.date || !draft.startTime || !draft.place.trim(),
	photo: draft.kind !== 'online' && !draft.photo,
});

// The line that says who hears it when a published event gets another date, time or place: "Verander je de datum, de
// tijd of de plek, dan krijgen de 5 aanmeldingen een melding." The database tells everyone who signed up (trigger
// notify_changed_event), also when a con is changed in its steps, so the plan form and the steps both say it first.
export const formatChangeNotice = (signupCount: number): string => (
	`Verander je de datum, de tijd of de plek, dan ${signupCount === 1 ? 'krijgt de aanmelding' : `krijgen de ${signupCount} aanmeldingen`} een melding.`
);

// The header of a page that changes a published event: its name, as a step ("Aanpassen") under the event's own page. A
// meetup is changed in the plan form and a con in the steps it was made in, and both stand under the event's page.
export const getChangeEventHeader = ({ id, name }: Pick<Tables<'events'>, 'id' | 'name'>): DashboardPageHeader => {
	const eventUrl = buildEventPageUrl(id);

	return {
		currentPath: eventUrl,
		title: name,
		parent: {
			value: name,
			url: eventUrl,
		},
		crumb: 'Aanpassen',
		tag: {
			value: 'Live',
			tone: 'good',
		},
	};
};

// Everyone at DAC is 16 or older, so an event for everyone is for 16 and up, and the event's page names no age.
export const EVERYONE_AGE = 16;

// The age an event is for as it is stored and shown under "Goed om te weten" ("18+"), and the age that means it is for
// everyone. The form stores it, and the preview and the check beside the form show it the way the event's page will.
// Null for an event for everyone, and while the age is still being typed.
export const getStoredAgeNote = ({ minimumAge }: Pick<EventDraft, 'minimumAge'>): string | null => {
	if (minimumAge === null || minimumAge <= EVERYONE_AGE) {
		return null;
	}

	return `${minimumAge}+`;
};
