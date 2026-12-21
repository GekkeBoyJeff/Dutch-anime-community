// What: hands an event to the browser as a calendar file: on a phone it opens in the calendar app, on a computer it
// downloads.
// Why: "In je agenda" does this in the dashboard's sign-up and on the event's page on the site.
// Use: downloadCalendarFile(calendarEvent, address, programme);

import { downloadFile } from '@/lib/downloadFile';
import { buildCalendarFile } from '@/modules/events/lib/buildCalendarFile';
import type { CalendarEvent, CalendarProgrammeItem } from '@/modules/events/lib/buildCalendarFile';

export const downloadCalendarFile = (calendarEvent: CalendarEvent, address: string | undefined, programme: CalendarProgrammeItem[]) => {
	const file = new Blob([buildCalendarFile(calendarEvent, address, programme)], { type: 'text/calendar' });

	downloadFile(file, `${calendarEvent.event.slug}.ics`);
};
