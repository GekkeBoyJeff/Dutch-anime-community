// What: what an event in a form still needs before it can be published: when and where (its name, date, time and
// place), and for a meetup its photo, the first thing people see in the agenda. An online event without a photo shows
// Amelia.
// Why: the plan form keeps "Publiceren" closed until it is all there, lists what is missing under "Nog nodig om te
// publiceren", and says it once more when someone saves too early.
// Use: const missing = findMissingEventFields(draft);

import type { MissingEventFields } from '@/modules/events/components/EventPreview/EventPreview';
import type { EventDraft } from '@/modules/events/data/eventDraft';

export const findMissingEventFields = (draft: EventDraft): MissingEventFields => ({
	whenAndWhere: !draft.name.trim() || !draft.date || !draft.startTime || !draft.place.trim(),
	photo: draft.kind !== 'online' && !draft.photo,
});
