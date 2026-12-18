// What: the first name of who someone on a con's staff turns to about the roster: the con's maker when they are on its
// staff, else "het event-team".
// Why: "Mijn blokken" and Start on a con day name the same person, in the notice, in a dialog and in a toast.
// Use: <Alert {...buildRosterNotice(edition, findContactName(edition))} />

import { getFirstName } from '@/lib/getFirstName';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';

export const findContactName = (edition: LoadedConEdition): string => {
	const contact = edition.staff.find((person) => person.memberId === edition.loaded.event.created_by);

	return contact ? getFirstName(contact.name) : 'het event-team';
};
