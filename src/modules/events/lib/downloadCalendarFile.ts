// What: hands an event to the browser as a calendar file: on a phone it opens in the calendar app, on a computer it
// downloads.
// Why: a file of its own, beside buildCalendarFile, so the sign-up and the event's page can both put an event in a
// calendar.
// Use: downloadCalendarFile(loadedEvent, address, programme);

import { downloadFile } from '@/lib/downloadFile';
import type { LoadedEvent } from '@/modules/events/data/events';
import { buildCalendarFile } from '@/modules/events/lib/buildCalendarFile';
import type { Tables } from '@/types/database.types';

export const downloadCalendarFile = (loadedEvent: LoadedEvent, address: string | undefined, programme: Tables<'programme_items'>[]) => {
	const file = new Blob([buildCalendarFile(loadedEvent, address, programme)], { type: 'text/calendar' });

	downloadFile(file, `${loadedEvent.event.slug}.ics`);
};
