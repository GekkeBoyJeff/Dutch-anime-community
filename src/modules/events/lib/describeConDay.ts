// The days of a con in words: all of them together, and one as a title.

import { formatDateTitle, formatWeekdaysWithMonth } from '@/lib/formatDates';
import type { ConEditionDay } from '@/modules/events/data/conEdition';
import type { ConDayTimes } from '@/modules/events/lib/calculateConDay';

// The days of a con in words: "za 11 – zo 12 december". Undefined while there are none. The steps of a con name its
// days in their list, and the preview beside them as the agenda will.
// The days come in their order.
export const formatConDays = (days: ConDayTimes[]): string | undefined => {
	const first = days[0];
	const last = days.at(-1);

	return first && last ? formatWeekdaysWithMonth(`${first.day}T12:00:00Z`, `${last.day}T12:00:00Z`) : undefined;
};

// A day of a con as a title: "Zaterdag 21 nov". The programme, the dialog of one part and the staff name the same day
// the same way.
export const formatDayTitle = (day: ConEditionDay): string => formatDateTitle(day.date, 'weekdayShortDay');
