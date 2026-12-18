// What: puts the parts of an event's programme in the order they happen, and writes when a part is: "13:00", and for a
// con of more days "Za 13:00".
// Why: a con has a programme per day, and a part after midnight belongs to the day before it, so sorting on the time
// alone would put it first. The site, the event's page, the calendar file and the steps of a new edition all show the
// parts in this order.
// Use: const programme = orderProgramme(data); formatProgrammeTime(item, true)

import { getDayOrder } from '@/lib/events/calculateConDay';
import { formatDate, formatTimeOfDay } from '@/lib/formatDates';

// What tells when a part is: its day, or null for an event that is no con and for a part that is on every day, and its
// time of day as a time column holds it ("13:00:00").
type ProgrammeTime = {
	day: string | null;
	starts_at: string;
};

// The day, then the time, for a con with the night after the day itself: compared as text.
const getSortKey = ({ day, starts_at: startsAt }: ProgrammeTime): string => (day === null ? startsAt : `${day} ${getDayOrder(startsAt)}`);

// A part without a day comes before the parts with one.
export const orderProgramme = <Item extends ProgrammeTime>(items: Item[]): Item[] => (
	items.toSorted((first, second) => getSortKey(first).localeCompare(getSortKey(second)))
);

// With `hasMoreDays` the day stands before the time, for a list that shows every day of the con together.
export const formatProgrammeTime = ({ day, starts_at: startsAt }: ProgrammeTime, hasMoreDays: boolean): string => {
	const time = formatTimeOfDay(startsAt);

	if (!day || !hasMoreDays) {
		return time;
	}

	const weekday = formatDate(`${day}T12:00:00Z`, 'shortWeekday');

	return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${time}`;
};
