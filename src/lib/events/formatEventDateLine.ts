// What: the day and the hours of an event as a member reads them: "Zo 29 nov · 13:00 – 18:00", or "Za 21 nov · 20:00"
// when it has no end.
// Why: an event's page and its card under "Op de planning" on Start write the same line, so it is written once.
// Use: formatEventDateLine(loaded.startsAt, loaded.endsAt)

import { formatDate, formatTimeSpan } from '@/lib/formatDates';

export const formatEventDateLine = (startsAt: Date, endsAt?: Date): string => {
	const day = formatDate(startsAt, 'shortWeekdayShortDay');
	const times = endsAt ? formatTimeSpan(startsAt, endsAt) : formatDate(startsAt, 'time');

	return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${times}`;
};
