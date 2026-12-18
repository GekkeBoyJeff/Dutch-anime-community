// What: what an event in a form still needs before it can be published: when and where (its name, date, time and
// place), and for a meetup or a con its photo, the first thing people see in the agenda. An online event without a
// photo shows Amelia.
// Why: the plan form and "Nieuwe editie" both keep "Publiceren" closed until it is all there, and list what is missing
// under "Nog nodig om te publiceren", so they ask the same.
// Use: const missing = findMissingEventFields(draft); with a con's dates and times taken from its days.

import type { EventDraft } from '@/data/events/eventDraft';
import type { MissingEventFields } from '@/materials/dashboard/events/EventPreview/EventPreview';

export const findMissingEventFields = (draft: EventDraft): MissingEventFields => ({
	whenAndWhere: !draft.name.trim() || !draft.date || !draft.startTime || !draft.place.trim(),
	photo: draft.kind !== 'online' && !draft.photo,
});
