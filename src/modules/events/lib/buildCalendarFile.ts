// What: an event as the text of a calendar file (.ics): its time, the address, a description (the contribution, the
// programme, the link) and a reminder the day before; a weekly event repeats every week; and that file handed to the
// browser.
// Why: "In je agenda" and "Zet in je agenda" after signing up, in the dashboard and on the event's page, give the same
// file, and the calendar format has rules of its own (UTC times, escaped text, CR LF) that belong in one place.
// Use: downloadCalendarFile(calendarEvent, address, programme);

import { downloadFile } from '@/lib/downloadFile';
import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { buildEventSiteUrl } from '@/lib/urls/buildEventUrls';
import { formatContribution } from '@/modules/events/lib/describeEvent';
import { formatProgrammeTime } from '@/modules/events/lib/orderProgramme';
import type { Tables } from '@/types/database.types';

// The event as the calendar file needs it: the dashboard's loaded event and the site's event both fit.
export type CalendarEvent = {
	// The fields of the event the file reads.
	event: Pick<Tables<'events'>, 'id' | 'slug' | 'name' | 'place' | 'is_weekly' | 'contribution' | 'contribution_cents' | 'bring_along'>;
	// When it starts; for a weekly event the next time.
	startsAt: Date;
	// When it ends. Defaults to two hours after the start.
	endsAt?: Date;
};

// A part of the programme, as a line in the notes.
export type CalendarProgrammeItem = Pick<Tables<'programme_items'>, 'day' | 'starts_at' | 'title'>;

// How long an event without an end lasts in the calendar.
const TWO_HOURS = 2 * MILLISECONDS_PER_HOUR;

// A calendar file lists times in UTC as 20261129T120000Z.
const toCalendarTime = (date: Date): string => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// A comma, a semicolon, a backslash and a new line have a meaning of their own in a calendar file, so they are escaped.
const escapeCalendarText = (text: string): string => text
	.replace(/\\/g, '\\\\')
	.replace(/;/g, '\\;')
	.replace(/,/g, '\\,')
	.replace(/\n/g, '\\n');

export const buildCalendarFile = (loadedEvent: CalendarEvent, address: string | undefined, programme: CalendarProgrammeItem[]): string => {
	const { event } = loadedEvent;
	const endsAt = loadedEvent.endsAt ?? new Date(loadedEvent.startsAt.getTime() + TWO_HOURS);
	const programmeLine = programme.map((item) => `${formatProgrammeTime(item, true)} ${item.title}`).join(' · ');
	const notes = [
		event.contribution && `Bijdrage ${formatContribution(event.contribution, event.contribution_cents)}`,
		event.bring_along && `Meenemen: ${event.bring_along}`,
		programmeLine,
		buildEventSiteUrl(event.slug),
	].filter(Boolean).join('\n');
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Dutch Anime Community//Dashboard//NL',
		'BEGIN:VEVENT',
		`UID:event-${event.id}@dutchanimecommunity.nl`,
		`DTSTAMP:${toCalendarTime(new Date())}`,
		`DTSTART:${toCalendarTime(loadedEvent.startsAt)}`,
		`DTEND:${toCalendarTime(endsAt)}`,
		event.is_weekly ? 'RRULE:FREQ=WEEKLY' : '',
		`SUMMARY:${escapeCalendarText(`${event.name} · DAC`)}`,
		`LOCATION:${escapeCalendarText(address ?? event.place ?? '')}`,
		`DESCRIPTION:${escapeCalendarText(notes)}`,
		`URL:${buildEventSiteUrl(event.slug)}`,
		'BEGIN:VALARM',
		'TRIGGER:-P1D',
		'ACTION:DISPLAY',
		`DESCRIPTION:${escapeCalendarText(event.name)}`,
		'END:VALARM',
		'END:VEVENT',
		'END:VCALENDAR',
	].filter(Boolean);

	// A calendar file ends every line with CR LF.
	return `${lines.join('\r\n')}\r\n`;
};

// Hands an event to the browser as a calendar file: on a phone it opens in the calendar app, on a computer it
// downloads. "In je agenda" does this in the dashboard's sign-up and on the event's page on the site.
export const downloadCalendarFile = (calendarEvent: CalendarEvent, address: string | undefined, programme: CalendarProgrammeItem[]) => {
	const file = new Blob([buildCalendarFile(calendarEvent, address, programme)], { type: 'text/calendar' });

	downloadFile(file, `${calendarEvent.event.slug}.ics`);
};
