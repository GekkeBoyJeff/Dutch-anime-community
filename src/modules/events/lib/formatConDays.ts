// What: the days of a con in words: "za 11 – zo 12 december". Undefined while there are none.
// Why: the steps of a con name its days in their list, and the preview beside them as the agenda will.
// Use: formatConDays(conDraft.days) ?? 'Nog geen datum'

import { formatWeekdaysWithMonth } from '@/lib/formatDates';
import type { ConDayTimes } from '@/modules/events/lib/calculateConDay';

// The days come in their order.
export const formatConDays = (days: ConDayTimes[]): string | undefined => {
	const first = days[0];
	const last = days.at(-1);

	return first && last ? formatWeekdaysWithMonth(`${first.day}T12:00:00Z`, `${last.day}T12:00:00Z`) : undefined;
};
